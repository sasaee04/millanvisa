import { currentModel, geminiKeyPresent, MISSING_KEY_MESSAGE } from "./gemini";
import { sql } from "./db";
import { financeSummary, searchAll, staleLeads, campaignRoi } from "./os";
import { getCase, getLead, listActivities, listLeads } from "./queries";
import { STAGES, labelOf } from "./catalog";
import { can, canAny } from "./access_check";
import { recordInScope } from "./access";
import { maskSensitive, maskValue } from "./mask";
import { enqueueAgentAction, pendingAgentCount } from "./agent_queue";
import { buildMilanOverview } from "./crm_adapt";
import { buildAgentSystemContext } from "./crm_intelligence";
import { todayJalali } from "./format";

const TOOLS = [
  { name: "who_to_call_today", description: "فهرست کارهای امروز و سرنخ‌هایی که باید تماس گرفته شود", parameters: { type: "object", properties: {} } },
  { name: "search_records", description: "جستجو در سرنخ، مخاطب، پرونده و فاکتور", parameters: { type: "object", properties: { q: { type: "string" } }, required: ["q"] } },
  { name: "summarize_case", description: "خلاصه پرونده یا سرنخ با نام یا شناسه", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "create_followups_for_quiet_leads", description: "برای سرنخ‌های ساکت یک کشور وظیفه پیگیری بساز", parameters: { type: "object", properties: { country: { type: "string" }, days: { type: "number" } } } },
  { name: "move_lead_stage", description: "مرحله یک سرنخ را تغییر بده", parameters: { type: "object", properties: { leadId: { type: "string" }, stage: { type: "string" } }, required: ["leadId", "stage"] } },
  { name: "draft_message", description: "پیش‌نویس پیام بساز و ارسال نکن", parameters: { type: "object", properties: { leadId: { type: "string" }, channel: { type: "string" }, body: { type: "string" } }, required: ["body"] } },
  { name: "draft_quote", description: "از روی لیست قیمت برای سرنخ پیش‌نویس پیشنهاد بساز", parameters: { type: "object", properties: { leadId: { type: "string" } }, required: ["leadId"] } },
  { name: "stalled_deals", description: "فرصت‌هایی که پیشنهاد گرفته‌اند ولی قرارداد نشده‌اند", parameters: { type: "object", properties: {} } },
  { name: "escalate_manager", description: "ارجاع یک سرنخ به مدیر فروش را برای تأیید انسانی پیشنهاد بده", parameters: { type: "object", properties: { leadId: { type: "string" }, reason: { type: "string" } }, required: ["leadId"] } },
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
            text: maskSensitive(`تو دستیار عملیاتی میلان ویزا هستی. فارسی جواب بده. برای کار با داده حتماً ابزارها را صدا بزن. هیچ پیامکی یا واتس‌اپی را ارسال نکن؛ فقط پیش‌نویس بساز و بگو تأیید کارشناس در صف تأیید لازم است. صدور ویزا را تضمین نکن. پاسخ ویزا را از پایگاه دانش بگو و نام مقاله را ذکر کن. شماره تلفن، ایمیل، مدرک هویتی و نشانی دقیق در داده‌های ارسالی پوشانده شده است.\n${await crmAgentContext(staffRole)}\n${await (await import("./kb")).kbGrounding()}`),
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

async function scopedLead(id: string) {
  const lead = await getLead(id);
  if (!lead) return null;
  if (!(await recordInScope({ assigneeId: lead.assignee_id, ownerName: lead.owner_name }))) return null;
  return lead;
}

async function scopedActivities() {
  const leads = await listLeads();
  const allowed = new Set(leads.map((lead) => lead.id));
  const activities = await listActivities();
  return activities.filter((item) => !item.lead_id || allowed.has(item.lead_id));
}

async function executeTool(name: string, args: Record<string, unknown>, staffRole: string) {
  if (name === "who_to_call_today") {
    if (!canAny(staffRole, ["crm", "tasks"])) return denied();
    const { listTasks } = await import("./os");
    const tasks = ((await listTasks({ today: true })) as { title: string; due_at: string | null; lead_id: string | null }[]).slice(0, 12);
    return { note: "کارهای امروز خوانده شد", data: { tasks: tasks.map((task) => ({ title: task.title, due_at: task.due_at, lead_id: task.lead_id })) } };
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
    const lead = leadId ? await scopedLead(leadId) : null;
    const item = caseId ? await getCase(caseId) : null;
    if (item) {
      const related = item.lead_id ? await scopedLead(item.lead_id) : null;
      if (!(await recordInScope({ assigneeId: related?.assignee_id, ownerName: item.owner_name ?? related?.owner_name }))) {
        return { note: "این پرونده در دامنه دسترسی شما نیست", data: { error: "forbidden" } };
      }
    }
    if (leadId && !lead) return { note: "سرنخ پیدا نشد", data: { error: "missing lead" } };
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
      await enqueueAgentAction({
        leadId: lead.id,
        actionType: "create_followup",
        channel: "system",
        title: `پیگیری ${lead.full_name}`,
        draftMessage: `پیگیری ${lead.full_name}`,
        rationale: "سرنخ ساکت؛ ساخت وظیفه پس از تأیید انسانی",
        source: "assistant",
        createdBy: "دستیار",
      });
      await enqueueAgentAction({
        leadId: lead.id,
        actionType: "send_whatsapp",
        channel: "whatsapp",
        title: `پیام پیگیری ${lead.full_name}`,
        draftMessage: `سلام ${lead.full_name}، اگر هنوز مایل به ادامه بررسی هستید، کارشناس میلان ویزا آماده پاسخ است. صدور ویزا تضمین نمی‌شود.`,
        rationale: "سرنخ ساکت؛ ارسال فقط پس از تأیید انسانی",
        source: "assistant",
        createdBy: "دستیار",
      });
    }
    return { note: `${picked.length} پیشنهاد پیگیری در صف تأیید ثبت شد و ارسال نشد`, data: { count: picked.length, leads: picked.map((l) => l.full_name) } };
  }
  if (name === "move_lead_stage") {
    if (!can(staffRole, "crm")) return denied();
    const stage = String(args.stage ?? "");
    if (!STAGES.some((s) => s.id === stage)) return { note: "مرحله نامعتبر", data: { error: "invalid stage" } };
    const lead = await scopedLead(String(args.leadId));
    if (!lead) return { note: "سرنخ پیدا نشد", data: { error: "missing lead" } };
    await enqueueAgentAction({
      leadId: lead.id,
      actionType: "advance_deal",
      channel: "system",
      title: `ارتقای مرحله ${lead.full_name}`,
      draftMessage: `انتقال به ${labelOf(STAGES, stage)}`,
      rationale: "تغییر مرحله پیشنهادی دستیار تا تأیید انسانی اجرا نمی‌شود",
      source: "assistant",
      createdBy: "دستیار",
      payload: { stage },
    });
    return { note: "تغییر مرحله در صف تأیید ثبت شد و هنوز اعمال نشده است", data: { ok: true, queued: true } };
  }
  if (name === "draft_message") {
    if (!canAny(staffRole, ["crm", "marketing"])) return denied();
    const lead = args.leadId ? await scopedLead(String(args.leadId)) : null;
    if (args.leadId && !lead) return { note: "سرنخ پیدا نشد", data: { error: "missing lead" } };
    const channel = String(args.channel ?? "whatsapp");
    const actionType = channel === "sms" ? "send_sms" : channel === "email" ? "send_email" : "send_whatsapp";
    const id = await enqueueAgentAction({
      leadId: lead?.id,
      actionType,
      channel,
      title: lead ? `پیش‌نویس پیام ${lead.full_name}` : "پیش‌نویس پیام",
      draftMessage: String(args.body ?? ""),
      rationale: "پیام پیشنهادی دستیار تا تأیید انسانی ارسال نمی‌شود",
      source: "assistant",
      createdBy: "دستیار",
    });
    return { note: "پیش‌نویس در صف تأیید ثبت شد و ارسال نشد", data: { actionId: id, needsConfirm: true } };
  }
  if (name === "stalled_deals") {
    if (!can(staffRole, "crm")) return denied();
    const leads = await listLeads();
    const activities = await scopedActivities();
    const built = buildMilanOverview(leads, activities, [], await pendingAgentCount());
    return {
      note: "فرصت‌های معطل خوانده شد",
      data: maskValue({
        stalled: built.stalled.map((item) => ({
          name: item.customer_name,
          title: item.deal_title,
          days: item.days_since_proposal,
          risk: item.risk_level,
          reason: item.stall_reason,
        })),
        at_risk: built.at_risk,
      }),
    };
  }
  if (name === "escalate_manager") {
    if (!can(staffRole, "crm")) return denied();
    const lead = await scopedLead(String(args.leadId));
    if (!lead) return { note: "سرنخ پیدا نشد", data: { error: "missing lead" } };
    await enqueueAgentAction({
      leadId: lead.id,
      actionType: "escalate_manager",
      channel: "system",
      title: `ارجاع ${lead.full_name} به مدیر فروش`,
      draftMessage: String(args.reason ?? `ارجاع ${lead.full_name} برای تصمیم مدیر فروش`),
      rationale: "ارجاع پیشنهادی دستیار تا تأیید انسانی ثبت نمی‌شود",
      source: "assistant",
      createdBy: "دستیار",
    });
    return { note: "ارجاع در صف تأیید ثبت شد", data: { queued: true } };
  }
  if (name === "draft_quote") {
    if (!can(staffRole, "crm")) return denied();
    const lead = await scopedLead(String(args.leadId));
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

async function crmAgentContext(staffRole: string) {
  if (!can(staffRole, "crm")) return "";
  const leads = await listLeads();
  const activities = await scopedActivities();
  const pending = await pendingAgentCount();
  const built = buildMilanOverview(leads, activities, [], pending);
  const customers = leads.map((lead, index) => ({
    id: index + 1,
    full_name: lead.full_name,
    company_name: null,
    mobile: lead.phone,
    email: lead.email,
    lifecycle_stage: (lead.lifecycle_stage === "applicant" || lead.lifecycle_stage === "customer" ? lead.lifecycle_stage : "lead") as "lead" | "applicant" | "customer",
    source: lead.source,
    assigned_to: lead.owner_name,
    notes: lead.notes,
    created_at: lead.created_at,
  }));
  const deals = leads.map((lead, index) => {
    const mapped = built.overview.customer_metrics[index + 1];
    return {
      id: lead.id,
      customer_id: index + 1,
      title: lead.full_name,
      process_key: lead.service ?? "intake",
      process_name: lead.service ?? "پذیرش",
      stage: (lead.stage === "proposal" ? "proposal_sent" : lead.stage === "contract" ? "negotiation" : lead.stage === "lost" ? "lost" : ["documents", "embassy", "approved"].includes(lead.stage) ? "won" : "qualification") as "qualification" | "proposal_sent" | "negotiation" | "won" | "lost",
      value_m_toman: lead.estimated_value_eur ?? 0,
      probability: lead.win_probability ?? mapped?.lead_score ?? 20,
      owner_username: lead.owner_name ?? "",
      proposal_sent_at: lead.proposal_sent_at ?? null,
      expected_close_jalali: "",
      next_followup_at: lead.next_followup_at ?? lead.due_at,
      stall_reason: lead.stall_reason ?? null,
      loss_reason: lead.lost_reason,
      created_at: lead.created_at,
      updated_at: lead.updated_at,
    };
  });
  const acts = activities
    .filter((item) => item.lead_id)
    .map((item, index) => {
      const customerId = leads.findIndex((lead) => lead.id === item.lead_id) + 1;
      return {
        id: item.id || String(index),
        customer_id: customerId || 1,
        deal_id: item.lead_id,
        channel: "system" as const,
        direction: "internal" as const,
        subject: item.summary,
        body: item.summary,
        author_username: item.actor ?? "",
        author_name: item.actor ?? "سامانه",
        created_at: item.created_at,
      };
    });
  const raw = buildAgentSystemContext({
    actorName: "کارشناس",
    actorRoles: [staffRole],
    todayJalali: todayJalali(),
    overview: built.overview,
    customers,
    deals,
    activities: acts,
    activeTasksCount: 0,
    activeInstancesCount: 0,
    slaCompliancePct: 0,
    topBottlenecks: [],
  });
  return maskSensitive(JSON.stringify(maskValue(JSON.parse(raw))));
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
