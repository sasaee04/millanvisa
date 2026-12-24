import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { writeAudit } from "./audit";
import { addActivity, getLead } from "./queries";
import { createTask, draftOutbox } from "./os";
import { STAGES, labelOf } from "./catalog";
import { ACTION_TYPE_FA, type AgentActionType } from "./crm_intelligence";

export type AgentActionRow = {
  id: string;
  lead_id: string | null;
  case_id: string | null;
  action_type: AgentActionType;
  channel: string;
  title: string;
  draft_message: string;
  rationale: string | null;
  due_jalali: string | null;
  status: string;
  source: string;
  payload: { stage?: string } | string | null;
  created_by: string | null;
  decided_by: string | null;
  decided_at: string | null;
  execution_note: string | null;
  is_sample: boolean;
  created_at: string;
  customer_name?: string | null;
};

export async function pendingAgentCount() {
  const row = await sqlOne<{ n: number }>("select count(*)::int as n from agent_actions where status = 'pending_approval'");
  return row?.n ?? 0;
}

export async function listAgentActions(status?: string) {
  const rows = status
    ? await sql<AgentActionRow>(
        `select a.*, l.full_name as customer_name
         from agent_actions a left join leads l on l.id = a.lead_id
         where a.status = $1
         order by a.created_at desc`,
        [status],
      )
    : await sql<AgentActionRow>(
        `select a.*, l.full_name as customer_name
         from agent_actions a left join leads l on l.id = a.lead_id
         order by a.created_at desc
         limit 80`,
      );
  return rows;
}

export async function enqueueAgentAction(input: {
  leadId?: string | null;
  caseId?: string | null;
  actionType: AgentActionType;
  channel?: string;
  title: string;
  draftMessage: string;
  rationale?: string;
  source: string;
  createdBy: string;
  payload?: Record<string, unknown>;
  sample?: boolean;
}) {
  if (input.leadId) {
    const existing = await sqlOne<{ id: string }>(
      `select id from agent_actions
       where lead_id = $1 and action_type = $2 and status = 'pending_approval'
       limit 1`,
      [input.leadId, input.actionType],
    );
    if (existing) return existing.id;
  }
  const id = randomUUID();
  await sql(
    `insert into agent_actions
      (id, lead_id, case_id, action_type, channel, title, draft_message, rationale, status, source, payload, created_by, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'pending_approval',$9,$10,$11,$12)`,
    [
      id,
      input.leadId ?? null,
      input.caseId ?? null,
      input.actionType,
      input.channel ?? "system",
      input.title.slice(0, 180),
      input.draftMessage.slice(0, 2000),
      input.rationale?.slice(0, 400) ?? null,
      input.source,
      input.payload ? JSON.stringify(input.payload) : null,
      input.createdBy.slice(0, 120),
      Boolean(input.sample),
    ],
  );
  return id;
}

function payloadOf(row: AgentActionRow) {
  if (!row.payload) return {};
  if (typeof row.payload === "string") return JSON.parse(row.payload) as { stage?: string };
  return row.payload;
}

export async function decideAgentAction(input: {
  id: string;
  decision: "approve" | "reject";
  draftMessage?: string;
  actor: string;
}) {
  const row = await sqlOne<AgentActionRow>("select * from agent_actions where id = $1", [input.id]);
  if (!row) return { ok: false as const, error: "پیشنهاد پیدا نشد" };
  if (row.status !== "pending_approval") return { ok: false as const, error: "این پیشنهاد قبلاً تعیین تکلیف شده است" };
  const draft = (input.draftMessage ?? row.draft_message).trim();
  if (input.decision === "approve" && !draft) return { ok: false as const, error: "متن اقدام خالی است" };

  if (input.decision === "reject") {
    await sql(
      `update agent_actions
       set status = 'rejected', draft_message = $2, decided_by = $3, decided_at = now(), execution_note = 'پیشنهاد رد شد و اجرا نشد'
       where id = $1`,
      [row.id, draft || row.draft_message, input.actor],
    );
    await writeAudit({
      actor: input.actor,
      action: "reject",
      entity: "agent_actions",
      entityId: row.id,
      summary: `رد پیشنهاد ${ACTION_TYPE_FA[row.action_type] ?? row.action_type}`,
    });
    return { ok: true as const, status: "rejected" };
  }

  let note = "اقدام تأیید شد";
  const lead = row.lead_id ? await getLead(row.lead_id) : null;
  if (row.action_type === "send_whatsapp" || row.action_type === "send_sms" || row.action_type === "send_email") {
    const channel = row.action_type === "send_sms" ? "sms" : row.action_type === "send_email" ? "email" : "whatsapp";
    const outboxId = await draftOutbox({
      channel,
      recipient: channel === "email" ? lead?.email : lead?.phone,
      leadId: lead?.id,
      body: draft,
    });
    note = `پیام پس از تأیید انسانی به‌صورت پیش‌نویس ${outboxId.slice(0, 8)} ثبت شد و هنوز ارسال نشده است`;
  } else if (row.action_type === "create_followup") {
    await createTask({ title: draft.slice(0, 160) || row.title, leadId: lead?.id, kind: "followup" });
    note = "وظیفه پیگیری ساخته شد";
  } else if (row.action_type === "advance_deal") {
    const stage = payloadOf(row).stage;
    if (!lead || !stage || !STAGES.some((item) => item.id === stage)) return { ok: false as const, error: "مرحله پیشنهادی نامعتبر است" };
    await sql(
      `update leads
       set stage = $1,
           stage_entered_at = now(),
           updated_at = now(),
           last_touch_at = now(),
           proposal_sent_at = case when $1 = 'proposal' then coalesce(proposal_sent_at, now()) else proposal_sent_at end,
           lifecycle_stage = case
             when $1 in ('contract', 'documents', 'embassy', 'approved') then 'customer'
             when $1 in ('qualified', 'consultation', 'proposal') then 'applicant'
             else lifecycle_stage
           end,
           converted_at = case when $1 in ('contract', 'documents', 'embassy', 'approved') then coalesce(converted_at, now()) else converted_at end
       where id = $2`,
      [stage, lead.id],
    );
    note = `مرحله به ${labelOf(STAGES, stage)} تغییر کرد`;
  } else if (row.action_type === "escalate_manager") {
    await createTask({ title: `ارجاع مدیر: ${row.title}`, leadId: lead?.id, kind: "followup" });
    note = "ارجاع به مدیر فروش ثبت شد";
  }

  if (lead) {
    await addActivity({
      leadId: lead.id,
      actor: input.actor,
      kind: "agent",
      channel: row.channel,
      direction: "outbound",
      summary: `${ACTION_TYPE_FA[row.action_type] ?? row.action_type}: ${draft.slice(0, 180)}`,
    });
  }

  await sql(
    `update agent_actions
     set status = 'approved_executed', draft_message = $2, decided_by = $3, decided_at = now(), execution_note = $4
     where id = $1`,
    [row.id, draft, input.actor, note],
  );
  await writeAudit({
    actor: input.actor,
    action: "approve",
    entity: "agent_actions",
    entityId: row.id,
    summary: note,
    after: { action: row.action_type, leadId: row.lead_id },
  });
  return { ok: true as const, status: "approved_executed", note };
}
