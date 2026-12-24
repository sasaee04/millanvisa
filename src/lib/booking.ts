import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { draftOutbox } from "./os";
import { addActivity } from "./queries";
import { writeAudit } from "./audit";

export async function listSlots() {
  return sql(
    `select s.*, m.full_name as staff_name
     from consultant_slots s
     left join staff_members m on m.id = s.staff_id
     where s.active = true
     order by s.weekday nulls last, s.start_hm`,
  );
}

export async function listAppointments() {
  return sql(
    `select a.*, m.full_name as staff_name, l.full_name as lead_name, l.code as lead_code
     from appointments a
     left join staff_members m on m.id = a.staff_id
     left join leads l on l.id = a.lead_id
     order by a.starts_at`,
  );
}

function hmOnDate(date: Date, hm: string) {
  const [h, m] = hm.split(":").map(Number);
  const next = new Date(date);
  next.setHours(h || 0, m || 0, 0, 0);
  return next;
}

export async function openTimes(days = 10) {
  const slots = await sql<{
    id: string;
    staff_id: string;
    weekday: number | null;
    slot_date: string | null;
    start_hm: string;
    end_hm: string;
    duration_min: number;
    staff_name: string | null;
  }>(
    `select s.*, m.full_name as staff_name from consultant_slots s
     left join staff_members m on m.id = s.staff_id where s.active = true`,
  );
  const booked = await sql<{ staff_id: string; starts_at: string }>(
    "select staff_id, starts_at from appointments where status = 'booked' and starts_at > now() - interval '1 day'",
  );
  const taken = new Set(booked.map((row) => `${row.staff_id}|${new Date(row.starts_at).toISOString()}`));
  const open: { staffId: string; staffName: string; startsAt: string; endsAt: string }[] = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const weekday = day.getDay();
    for (const slot of slots) {
      const dateMatch = slot.slot_date && new Date(slot.slot_date).toDateString() === day.toDateString();
      if (slot.weekday != null && slot.weekday !== weekday && !dateMatch) continue;
      if (slot.weekday == null && !dateMatch) continue;
      let cursor = hmOnDate(day, slot.start_hm);
      const end = hmOnDate(day, slot.end_hm);
      while (cursor.getTime() + slot.duration_min * 60000 <= end.getTime()) {
        const startsAt = cursor.toISOString();
        if (cursor.getTime() > Date.now() + 30 * 60000 && !taken.has(`${slot.staff_id}|${startsAt}`)) {
          open.push({
            staffId: slot.staff_id,
            staffName: slot.staff_name ?? "مشاور",
            startsAt,
            endsAt: new Date(cursor.getTime() + slot.duration_min * 60000).toISOString(),
          });
        }
        cursor = new Date(cursor.getTime() + slot.duration_min * 60000);
      }
    }
  }
  return open.slice(0, 40);
}

export async function bookAppointment(input: {
  staffId: string;
  startsAt: string;
  endsAt: string;
  leadId?: string | null;
  name: string;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  actor: string;
}) {
  const clash = await sqlOne(
    "select id from appointments where staff_id = $1 and status = 'booked' and starts_at = $2",
    [input.staffId, input.startsAt],
  );
  if (clash) throw new Error("این زمان قبلاً رزرو شده است");
  const id = randomUUID();
  await sql(
    `insert into appointments (id, lead_id, staff_id, starts_at, ends_at, status, client_name, client_phone, client_email, notes, is_sample)
     values ($1,$2,$3,$4,$5,'booked',$6,$7,$8,$9,false)`,
    [id, input.leadId ?? null, input.staffId, input.startsAt, input.endsAt, input.name, input.phone ?? null, input.email ?? null, input.notes ?? null],
  );
  const when = new Date(input.startsAt).toLocaleString("fa-IR");
  const body = `یادآوری مشاوره میلان ویزا برای ${input.name} در ${when}. دفتر ونک. صدور ویزا تضمین نمی‌شود.`;
  if (input.phone) {
    await draftOutbox({ channel: "sms", recipient: input.phone, leadId: input.leadId, body });
    await draftOutbox({ channel: "whatsapp", recipient: input.phone, leadId: input.leadId, body });
  }
  if (input.email) await draftOutbox({ channel: "email", recipient: input.email, leadId: input.leadId, body });
  await sql("update appointments set reminder_drafted = true where id = $1", [id]);
  if (input.leadId) {
    await addActivity({ leadId: input.leadId, actor: input.actor, kind: "booking", summary: `مشاوره برای ${when} رزرو شد` });
  }
  await writeAudit({ actor: input.actor, action: "create", entity: "appointments", entityId: id, summary: `رزرو مشاوره ${input.name}`, after: input });
  return id;
}

export async function markAppointment(id: string, status: "completed" | "no_show" | "cancelled", actor: string) {
  const before = await sqlOne("select * from appointments where id = $1", [id]);
  await sql("update appointments set status = $1, no_show = $2 where id = $3", [status, status === "no_show", id]);
  await writeAudit({
    actor,
    action: "update",
    entity: "appointments",
    entityId: id,
    summary: `وضعیت نوبت به ${status} تغییر کرد`,
    before,
    after: { status },
  });
}

export function appointmentIcs(row: { id: string; client_name: string | null; starts_at: string; ends_at: string; notes: string | null }) {
  const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Milan Visa//FA",
    "BEGIN:VEVENT",
    `UID:${row.id}@milan-visa`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(row.starts_at)}`,
    `DTEND:${stamp(row.ends_at)}`,
    `SUMMARY:مشاوره میلان ویزا — ${row.client_name ?? "متقاضی"}`,
    `DESCRIPTION:${(row.notes ?? "مشاوره رایگان دفتر ونک").replace(/\n/g, " ")}`,
    "LOCATION:تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export async function draftDueReminders() {
  const due = await sql<{ id: string; lead_id: string | null; client_name: string | null; client_phone: string | null; client_email: string | null; starts_at: string }>(
    `select id, lead_id, client_name, client_phone, client_email, starts_at
     from appointments
     where status = 'booked' and reminder_drafted = false
       and starts_at between now() and now() + interval '26 hours'`,
  );
  for (const row of due) {
    const body = `یادآوری: مشاوره ${row.client_name ?? ""} فردا برگزار می‌شود. صدور ویزا تضمین نمی‌شود.`;
    if (row.client_phone) {
      await draftOutbox({ channel: "sms", recipient: row.client_phone, leadId: row.lead_id, body });
      await draftOutbox({ channel: "whatsapp", recipient: row.client_phone, leadId: row.lead_id, body });
    }
    if (row.client_email) await draftOutbox({ channel: "email", recipient: row.client_email, leadId: row.lead_id, body });
    await sql("update appointments set reminder_drafted = true where id = $1", [row.id]);
  }
  return due.length;
}
