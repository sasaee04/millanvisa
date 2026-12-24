import { randomUUID } from "node:crypto";
import { isUuid, withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";
import { appointmentIcs, bookAppointment, listAppointments, listSlots, markAppointment, openTimes } from "@/lib/booking";

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("ics")) {
    return withStaff(request, async (staff) => {
      const role = await currentRole(staff);
      if (!canAny(role, ["crm", "booking"])) return json({ error: "دسترسی رزرو را ندارید" }, 403);
      const id = url.searchParams.get("ics") ?? "";
      const rows = await sql<{ id: string; client_name: string | null; starts_at: string; ends_at: string; notes: string | null }>(
        "select id, client_name, starts_at, ends_at, notes from appointments where id = $1",
        [id],
      );
      if (!rows[0]) return json({ error: "نوبت پیدا نشد" }, 404);
      return new Response(appointmentIcs(rows[0]), {
        headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": "attachment; filename=milan-visa.ics" },
      });
    });
  }
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "booking"])) return json({ error: "دسترسی رزرو را ندارید" }, 403);
    const [slots, appointments, open, consultants] = await Promise.all([
      listSlots(),
      listAppointments(),
      openTimes(),
      sql("select id, full_name from staff_members where active = true order by full_name"),
    ]);
    return json({ slots, appointments, open, staff: consultants });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "booking"])) return json({ error: "دسترسی رزرو را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (body?.action === "slot") {
      const id = randomUUID();
      await sql(
        `insert into consultant_slots (id, staff_id, weekday, start_hm, end_hm, duration_min, is_sample)
         values ($1,$2,$3,$4,$5,$6,false)`,
        [id, String(body.staffId ?? ""), Number(body.weekday ?? 6), String(body.start ?? "10:00"), String(body.end ?? "13:00"), Number(body.duration ?? 45)],
      );
      return json({ id }, 201);
    }
    const id = await bookAppointment({
      staffId: String(body?.staffId ?? ""),
      startsAt: String(body?.startsAt ?? ""),
      endsAt: String(body?.endsAt ?? ""),
      leadId: body?.leadId ? String(body.leadId) : null,
      name: String(body?.name ?? "متقاضی"),
      phone: body?.phone ? String(body.phone) : null,
      email: body?.email ? String(body.email) : null,
      notes: body?.notes ? String(body.notes) : null,
      actor: staffActor(staff),
    });
    return json({ id }, 201);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "booking"])) return json({ error: "دسترسی رزرو را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; status?: "completed" | "no_show" | "cancelled" } | null;
    if (!body?.id || !isUuid(body.id) || !body.status) return json({ error: "شناسه و وضعیت لازم است" }, 400);
    await markAppointment(body.id, body.status, staffActor(staff));
    return json({ ok: true });
  });
}
