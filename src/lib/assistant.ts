import { currentModel, geminiKeyPresent, MISSING_KEY_MESSAGE } from "./gemini";
import { sql } from "./db";
import { createTask, draftOutbox, financeSummary, searchAll, staleLeads, campaignRoi } from "./os";
import { getCase, getLead, listLeads } from "./queries";
import { STAGES, labelOf } from "./catalog";
import { can, canAny } from "./roles";
import { maskSensitive, maskValue } from "./mask";

const TOOLS = [
  { name: "who_to_call_today", description: "فهرست کارهای امروز و سرنخ‌هایی که باید تماس گرفته شود", parameters: { type: "object", properties: {} } },
  { name: "search_records", description: "جستجو در سرنخ، مخاطب، پرونده و فاکتور", parameters: { type: "object", properties: { q: { type: "string" } }, required: ["q"] } },
  { name: "summarize_case", description: "خلاصه پرونده یا سرنخ با نام یا شناسه", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "create_followups_for_quiet_leads", description: "برای سرنخ‌های ساکت یک کشور وظیفه پیگیری بساز", parameters: { type: "object", properties: { country: { type: "string" }, days: { type: "number" } } } },
  { name: "move_lead_stage", description: "مرحله یک سرنخ را تغییر بده", parameters: { type: "object", properties: { leadId: { type: "string" }, stage: { type: "string" } }, required: ["leadId", "stage"] } },
  { name: "draft_message", description: "پیش‌نویس پیام بساز و ارسال نکن", parameters: { type: "object", properties: { leadId: { type: "string" }, channel: { type: "string" }, body: { type: "string" } }, required: ["body"] } },
  { name: "draft_quote", description: "از روی لیست قیمت برای سرنخ پیش‌نویس پیشنهاد بساز", parameters: { type: "object", properties: { leadId: { type: "string" } }, required: ["leadId"] } },
  { name: "campaign_performance", description: "عملکرد کمپین و منبع سرنخ تا درآمد", parameters: { type: "object", properties: {} } },
  { name: "finance_snapshot", description: "درآمد، مطالبات و فاکتورهای معوق", parameters: { type: "object", properties: {} } },
];

export async function runAssistant(messages: { role: "user" | "model"; text: string }[], staffRole = "consultant") {
  if (!geminiKeyPresent()) return { ok: false as const, error: MISSING_KEY_MESSAGE, missingKey: true };
  const key = process.env.GEMINI_API_KEY!.trim();
  const model = await currentModel();
  const contents: unknown[] = messages.map((m) => ({ role: m.role, parts: [{ text: maskSensitive(m.text) }] }));
  const actions: string[] = [];

  for (let step = 0; step < 6; step++) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: maskSensitive(`تو دستیار عملیاتی میلان ویزا هستی. فارسی جواب بده. برای کار با داده حتماً ابزارها را صدا بزن. هیچ پیامکی یا واتس‌اپی را ارسال نکن؛ فقط پیش‌نویس بساز و بگو تأیید کارشناس لازم است. صدور ویزا را تضمین نکن. پاسخ ویزا را از پایگاه دانش بگو و نام مقاله را ذکر کن. شماره تلفن، ایمیل، مدرک هویتی و نشانی دقیق در داده‌های ارسالی پوشانده شده است.\n${await (await import("./kb")).kbGrounding()}`),
          }],
        },
        contents,
        tools: [{ functionDeclarations: TOOLS }],
      }),
    });
    const payload = await response.json() as {
      error?: { message?: string };
      candidates?: { content?: { parts?: { text?: string; functionCall?: { name: string; args?: Record<string, unknown> } }[] } }[];
    };
    if (!response.ok) return { ok: false as const, error: payload.error?.message || "خطای Gemini" };
    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);
    if (!calls.length) {
      const text = parts.map((p) => p.text ?? "").join("\n").trim() || "پاسخی آماده نشد.";
      return { ok: true as const, text, actions, model };
    }
    contents.push({ role: "model", parts });
    const responseParts = [];
    for (const part of calls) {
      const call = part.functionCall!;
      const result = await executeTool(call.name, call.args ?? {}, staffRole);
      actions.push(result.note);
      responseParts.push({ functionResponse: { name: call.name, response: maskValue(result.data) } });
    }
    contents.push({ role: "user", parts: responseParts });
  }
  return { ok: true as const, text: "چند اقدام انجام شد. جزئیات را در سامانه ببینید.", actions, model };
}

function denied() {
  return { note: "این نقش به این اقدام دسترسی ندارد", data: { error: "forbidden" } };
}

async function executeTool(name: string, args: Record<string, unknown>, staffRole: string) {
  if (name === "who_to_call_today") {
    if (!canAny(staffRole, ["crm", "tasks"])) return denied();
    const tasks = await sql("select title, due_at, lead_id from tasks where status = 'open' and (due_at is null or due_at::date <= current_date) order by due_at limit 12");
    return { note: "کارهای امروز خوانده شد", data: { tasks } };
  }
  if (name === "search_records") {
    if (!canAny(staffRole, ["crm", "finance", "finance_read"])) return denied();
    return { note: "جستجو انجام شد", data: await searchAll(String(args.q ?? "")) };
  }
  if (name === "summarize_case") {
    if (!can(staffRole, "crm")) return denied();
    const q = String(args.query ?? "");
    const found = await searchAll(q);
    const leadId = (found.leads[0] as { id?: string } | undefined)?.id;
    const caseId = (found.cases[0] as { id?: string } | undefined)?.id;
    const lead = leadId ? await getLead(leadId) : null;
    const item = caseId ? await getCase(caseId) : null;
    return { note: "خلاصه پرونده آماده شد", data: { lead, case: item } };
  }
  if (name === "create_followups_for_quiet_leads") {
    if (!can(staffRole, "crm")) return denied();
    const days = Number(args.days ?? 5);
    const country = args.country ? String(args.country) : "";
    const quiet = (await staleLeads(days)) as { id: string; full_name: string; country: string | null; phone: string | null }[];
    const countryId = resolveCountry(country);
    const picked = quiet.filter((lead) => !countryId || lead.country === countryId);
    for (const lead of picked) {
      await createTask({ title: `پیگیری ${lead.full_name}`, leadId: lead.id, kind: "followup" });
      await draftOutbox({
        channel: "whatsapp",
        recipient: lead.phone,
        leadId: lead.id,
        body: `سلام ${lead.full_name}، اگر هنوز مایل به ادامه بررسی هستید، کارشناس میلان ویزا آماده پاسخ است. صدور ویزا تضمین نمی‌شود.`,
      });
    }
    return { note: `${picked.length} پیگیری ساخته شد و ارسال نشد`, data: { count: picked.length, leads: picked.map((l) => l.full_name) } };
  }
  if (name === "move_lead_stage") {
    if (!can(staffRole, "crm")) return denied();
    const stage = String(args.stage ?? "");
    if (!STAGES.some((s) => s.id === stage)) return { note: "مرحله نامعتبر", data: { error: "invalid stage" } };
    await sql("update leads set stage = $1, stage_entered_at = now(), updated_at = now(), last_touch_at = now() where id = $2", [stage, String(args.leadId)]);
    return { note: `مرحله به ${labelOf(STAGES, stage)} تغییر کرد`, data: { ok: true } };
  }
  if (name === "draft_message") {
    if (!canAny(staffRole, ["crm", "marketing"])) return denied();
    const lead = args.leadId ? await getLead(String(args.leadId)) : null;
    const id = await draftOutbox({
      channel: String(args.channel ?? "whatsapp"),
      recipient: lead?.phone,
      leadId: lead?.id,
      body: String(args.body ?? ""),
    });
    return { note: "پیش‌نویس ساخته شد و ارسال نشد", data: { outboxId: id, needsConfirm: true } };
  }
  if (name === "draft_quote") {
    if (!can(staffRole, "crm")) return denied();
    const lead = await getLead(String(args.leadId));
    if (!lead) return { note: "سرنخ پیدا نشد", data: { error: "missing lead" } };
    const price = await sql<{ title: string; amount_eur: number }>(
      "select title, amount_eur from price_items where service = $1 and country = $2 limit 1",
      [lead.service, lead.country],
    );
    const { randomUUID } = await import("node:crypto");
    const id = randomUUID();
    const code = `QT-${Date.now().toString().slice(-4)}`;
    await sql("insert into quotes (id, code, lead_id, title, status, total_eur, notes, is_sample) values ($1,$2,$3,$4,'draft',$5,$6,false)", [
      id,
      code,
      lead.id,
      price[0]?.title ?? `پیشنهاد ${lead.full_name}`,
      price[0]?.amount_eur ?? 0,
      "پیش‌نویس دستیار از لیست قیمت نمونه",
    ]);
    return { note: `پیشنهاد ${code} ساخته شد`, data: { lead: lead.full_name, code, price: price[0] ?? null } };
  }
  if (name === "campaign_performance") {
    if (!canAny(staffRole, ["marketing", "reports"])) return denied();
    return { note: "عملکرد کمپین خوانده شد", data: { rows: await campaignRoi() } };
  }
  if (name === "finance_snapshot") {
    if (!canAny(staffRole, ["finance", "finance_read"])) return denied();
    const snap = await financeSummary();
    return { note: "وضعیت مالی خوانده شد", data: { revenue: snap.revenue, receivables: snap.receivables, overdue: snap.overdue.length } };
  }
  void listLeads;
  return { note: "ابزار ناشناخته", data: { error: name } };
}

function resolveCountry(value: string) {
  const map: Record<string, string> = {
    اسپانیا: "spain",
    یونان: "greece",
    فرانسه: "france",
    سوئیس: "switzerland",
    عمان: "oman",
    دبی: "dubai",
    انگلیس: "uk",
    spain: "spain",
    greece: "greece",
    france: "france",
    switzerland: "switzerland",
    oman: "oman",
    dubai: "dubai",
    uk: "uk",
  };
  const trimmed = value.trim();
  if (!trimmed) return "";
  for (const [key, id] of Object.entries(map)) {
    if (trimmed.includes(key)) return id;
  }
  return trimmed;
}
