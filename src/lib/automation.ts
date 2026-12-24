import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { staleLeads } from "./os";
import { addActivity } from "./queries";
import { enqueueAgentAction } from "./agent_queue";

type Rule = {
  id: string;
  name: string;
  trigger_type: string;
  conditions: { days?: number } | string;
  actions: { type: string }[] | string;
};

function parseJson<T>(value: T | string): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value;
}

export async function runAutomations(trigger?: string) {
  const rules = await sql<Rule>(
    trigger
      ? "select * from automation_rules where enabled = true and trigger_type = $1"
      : "select * from automation_rules where enabled = true",
    trigger ? [trigger] : [],
  );
  const results: string[] = [];
  for (const rule of rules) {
    const summary = await applyRule(rule);
    await sql("insert into automation_logs (id, rule_id, status, summary) values ($1,$2,'ok',$3)", [
      randomUUID(),
      rule.id,
      summary,
    ]);
    results.push(summary);
  }
  return results;
}

async function applyRule(rule: Rule) {
  const conditions = parseJson<{ days?: number }>(rule.conditions);
  const actions = parseJson<{ type: string }[]>(rule.actions);
  if (rule.trigger_type === "lead_created") {
    const fresh = await sql<{ id: string; full_name: string; phone: string | null; country: string | null }>(
      "select id, full_name, phone, country from leads where stage = 'new' and created_at > now() - interval '2 days'",
    );
    for (const lead of fresh) {
      if (actions.some((a) => a.type === "assign_round_robin")) {
        const staff = await sql<{ id: string }>(
          "select id from staff_members where role = 'consultant' and active = true and ($1 = '' or countries ilike $2) order by full_name",
          [lead.country ?? "", `%${lead.country ?? ""}%`],
        );
        const pick = staff[Math.abs(hash(lead.id)) % Math.max(staff.length, 1)];
        if (pick) await sql("update leads set assignee_id = $1, owner_name = (select full_name from staff_members where id = $1) where id = $2 and assignee_id is null", [pick.id, lead.id]);
      }
      if (actions.some((a) => a.type === "score") ) {
        await sql("update leads set heat = coalesce(heat, 'unknown'), next_action = coalesce(next_action, 'تماس اول') where id = $1", [lead.id]);
      }
      if (actions.some((a) => a.type === "draft_welcome")) {
        await enqueueAgentAction({
          leadId: lead.id,
          actionType: "send_whatsapp",
          channel: "whatsapp",
          title: `خوش‌آمد ${lead.full_name}`,
          draftMessage: `سلام ${lead.full_name}، درخواست شما در میلان ویزا ثبت شد. برای مشاوره رایگان حضوری در دفتر ونک با ما در تماس باشید. صدور ویزا تضمین نمی‌شود.`,
          rationale: "قانون اتوماسیون سرنخ جدید؛ ارسال فقط پس از تأیید انسانی",
          source: "automation",
          createdBy: "اتوماسیون",
        });
      }
    }
    return `${rule.name}: ${fresh.length} سرنخ جدید بررسی شد`;
  }
  if (rule.trigger_type === "lead_silent") {
    const days = conditions.days ?? 5;
    const quiet = await staleLeads(days);
    for (const lead of quiet as { id: string; full_name: string; phone: string | null }[]) {
      if (actions.some((a) => a.type === "create_followup")) {
        await enqueueAgentAction({
          leadId: lead.id,
          actionType: "create_followup",
          channel: "system",
          title: `پیگیری سکوت ${lead.full_name}`,
          draftMessage: `پیگیری سکوت ${lead.full_name}`,
          rationale: "قانون اتوماسیون سکوت سرنخ؛ وظیفه پس از تأیید انسانی ساخته می‌شود",
          source: "automation",
          createdBy: "اتوماسیون",
        });
      }
      if (actions.some((a) => a.type === "draft_followup")) {
        await enqueueAgentAction({
          leadId: lead.id,
          actionType: "send_whatsapp",
          channel: "whatsapp",
          title: `پیگیری واتس‌اپ ${lead.full_name}`,
          draftMessage: `سلام ${lead.full_name}، اگر هنوز برای اقدام مهاجرتی سؤال دارید، کارشناس میلان ویزا آماده راهنمایی است. صدور ویزا تضمین نمی‌شود.`,
          rationale: "قانون اتوماسیون سکوت سرنخ؛ ارسال فقط پس از تأیید انسانی",
          source: "automation",
          createdBy: "اتوماسیون",
        });
      }
    }
    return `${rule.name}: ${quiet.length} سرنخ ساکت`;
  }
  if (rule.trigger_type === "missing_docs") {
    const cases = await sql<{ id: string; lead_id: string | null; title: string }>(
      "select id, lead_id, title from cases where docs_deficient = true",
    );
    for (const item of cases) {
      const lead = item.lead_id ? await sql<{ phone: string | null; full_name: string }>("select phone, full_name from leads where id = $1", [item.lead_id]) : [];
      await enqueueAgentAction({
        leadId: item.lead_id,
        caseId: item.id,
        actionType: "send_sms",
        channel: "sms",
        title: `یادآوری مدارک ${item.title}`,
        draftMessage: `${lead[0]?.full_name ?? "متقاضی"}، بخشی از مدارک پرونده هنوز ناقص است. لطفاً با کارشناس میلان ویزا هماهنگ کنید.`,
        rationale: "قانون مدارک ناقص؛ پیامک فقط پس از تأیید انسانی ارسال می‌شود",
        source: "automation",
        createdBy: "اتوماسیون",
      });
    }
    return `${rule.name}: ${cases.length} پرونده ناقص`;
  }
  if (rule.trigger_type === "invoice_overdue") {
    const invoices = await sql<{ id: string; code: string; lead_id: string | null; title: string }>(
      "select id, code, lead_id, title from invoices where status <> 'paid' and due_at < now()",
    );
    for (const invoice of invoices) {
      await enqueueAgentAction({
        leadId: invoice.lead_id,
        actionType: "send_sms",
        channel: "sms",
        title: `یادآوری فاکتور ${invoice.code}`,
        draftMessage: `یادآوری مالی میلان ویزا: ${invoice.code} هنوز تسویه نشده است.`,
        rationale: "قانون فاکتور معوق؛ پیامک فقط پس از تأیید انسانی ارسال می‌شود",
        source: "automation",
        createdBy: "اتوماسیون",
      });
    }
    return `${rule.name}: ${invoices.length} فاکتور معوق`;
  }
  if (rule.trigger_type === "stage_change") {
    await addActivity({ actor: "اتوماسیون", kind: "notify", summary: "اعلان تغییر مرحله در صف داخلی ثبت شد" });
    return `${rule.name}: اعلان داخلی ثبت شد`;
  }
  return `${rule.name}: اقدامی تعریف نشده`;
}

function hash(value: string) {
  return [...value].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
}
