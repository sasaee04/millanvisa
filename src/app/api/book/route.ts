import { json } from "@/lib/auth";
import { isUuid } from "@/lib/api";
import { sqlOne } from "@/lib/db";
import { bookAppointment, openTimes } from "@/lib/booking";
import { createLeadFromIntake } from "@/lib/os";
import { normalizePhone } from "@/lib/format";

export async function GET() {
  return json({ open: await openTimes(14), office: "تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲" });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name ?? "").trim();
  const phone = normalizePhone(String(body?.phone ?? ""));
  if (!name || !phone) return json({ error: "نام و تلفن لازم است" }, 400);
  if (!isUuid(String(body?.staffId ?? "")) || !body?.startsAt || !body?.endsAt) return json({ error: "زمان مشاوره نامعتبر است" }, 400);
  let lead = await sqlOne<{ id: string }>("select id from leads where phone = $1 order by updated_at desc limit 1", [phone]);
  if (!lead) {
    const created = await createLeadFromIntake({
      channel: "booking",
      full_name: name,
      phone,
      source: "form",
      text: String(body?.notes ?? "رزرو مشاوره از صفحه عمومی"),
    });
    lead = { id: created.id };
  }
  const portal = body?.portalToken
    ? await sqlOne<{ lead_id: string | null }>("select lead_id from portal_links where token = $1", [String(body.portalToken)])
    : null;
  const id = await bookAppointment({
    staffId: String(body?.staffId ?? ""),
    startsAt: String(body?.startsAt ?? ""),
    endsAt: String(body?.endsAt ?? ""),
    leadId: portal?.lead_id ?? lead.id,
    name,
    phone,
    email: body?.email ? String(body.email) : null,
    notes: body?.notes ? String(body.notes) : "رزرو متقاضی",
    actor: "متقاضی",
  });
  return json({ id }, 201);
}
