import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { enqueueAgentAction } from "./agent_queue";

export async function listDues() {
  return sql(
    `select d.*, l.full_name, l.phone, l.is_sample as lead_sample
     from legal_dues d left join leads l on l.id = d.lead_id
     order by d.due_at asc`,
  );
}

export async function queueDueReminders(actor: string, withinDays = 60) {
  const rows = await sql<{ id: string; lead_id: string | null; title: string; due_at: string; full_name: string | null }>(
    `select d.id, d.lead_id, d.title, d.due_at, l.full_name
     from legal_dues d left join leads l on l.id = d.lead_id
     where d.status = 'open' and d.reminder_queued = false and d.due_at <= now() + ($1 || ' days')::interval`,
    [String(withinDays)],
  );
  let queued = 0;
  for (const row of rows) {
    await enqueueAgentAction({
      leadId: row.lead_id,
      actionType: "send_whatsapp",
      channel: "whatsapp",
      title: `یادآوری سررسید: ${row.title}`,
      draftMessage: `یادآوری میلان ویزا: ${row.title} نزدیک است. برای هماهنگی تمدید با کارشناس در تماس باشید. صدور ویزا تضمین نمی‌شود.`,
      rationale: "سررسید قانونی در پنجره ۶۰ روزه — پیش‌نویس تا تأیید ارسال نمی‌شود",
      source: "automation",
      createdBy: actor,
      payload: { dueId: row.id },
    });
    await sql("update legal_dues set reminder_queued = true where id = $1", [row.id]);
    queued += 1;
  }
  return queued;
}

export async function addDue(input: { leadId?: string | null; kind: string; title: string; dueAt: string; notes?: string }) {
  const id = randomUUID();
  await sql(
    `insert into legal_dues (id, lead_id, kind, title, due_at, notes, is_sample) values ($1,$2,$3,$4,$5,$6,false)`,
    [id, input.leadId || null, input.kind, input.title.slice(0, 160), input.dueAt, input.notes?.slice(0, 400) || null],
  );
  return id;
}

export async function dueExists(id: string) {
  return sqlOne<{ id: string }>("select id from legal_dues where id = $1", [id]);
}
