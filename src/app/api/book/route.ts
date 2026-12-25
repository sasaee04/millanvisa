import { json } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { bookAppointment, openTimes } from "@/lib/booking";
import { createLeadFromIntake } from "@/lib/os";
import { fromFaDigits, normalizePhone } from "@/lib/format";
import { rateLimit } from "@/lib/gemini";

function canonicalPhone(value: string) {
  let phone = normalizePhone(fromFaDigits(value));
  if (phone.startsWith("+98")) phone = `0${phone.slice(3)}`;
  if (phone.startsWith("0098")) phone = `0${phone.slice(4)}`;
  if (phone.startsWith("98") && phone.length === 12) phone = `0${phone.slice(2)}`;
  return phone;
}

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

function publicSlots(open: Awaited<ReturnType<typeof openTimes>>) {
  const seen = new Set<string>();
  const slots: { startsAt: string; endsAt: string }[] = [];
  for (const slot of open) {
    const key = `${slot.startsAt}|${slot.endsAt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    slots.push({ startsAt: slot.startsAt, endsAt: slot.endsAt });
  }
  return slots;
}

export async function GET() {
  return json({ open: publicSlots(await openTimes(14)) });
}

export async function POST(request: Request) {
  if (!rateLimit(`book:${clientKey(request)}`, 8, 10 * 60 * 1000)) {
    return json({ error: "تعداد رزرو زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const phone = canonicalPhone(String(body?.phone ?? ""));
  const startsAt = String(body?.startsAt ?? "");
  const endsAt = String(body?.endsAt ?? "");
  const sessionType = String(body?.sessionType ?? "").trim();
  const sessionNote = sessionType === "حضوری" || sessionType === "آنلاین" ? sessionType : "";
  if (name.length < 2) return json({ error: "نام لازم است" }, 400);
  if (!/^09\d{9}$/.test(phone)) return json({ error: "شماره تلفن معتبر نیست" }, 400);
  if (!rateLimit(`book-phone:${phone}`, 3, 60 * 60 * 1000)) {
    return json({ error: "برای این شماره چند رزرو ثبت شده است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
    return json({ error: "زمان مشاوره نامعتبر است" }, 400);
  }
  const open = await openTimes(14);
  const slot = open.find((item) => item.startsAt === start.toISOString() && item.endsAt === end.toISOString());
  if (!slot) return json({ error: "این زمان دیگر آزاد نیست" }, 409);

  const portalToken = String(body?.portalToken ?? "");
  const { isLinkToken } = await import("@/lib/link_token");
  const portal = isLinkToken(portalToken)
    ? await sqlOne<{ lead_id: string | null }>("select lead_id from portal_links where token = $1", [portalToken])
    : null;
  let leadId = portal?.lead_id ?? null;
  if (!leadId) {
    const existing = await sqlOne<{ id: string }>("select id from leads where phone = $1 order by updated_at desc limit 1", [phone]);
    if (existing) leadId = existing.id;
    else {
      const created = await createLeadFromIntake({
        channel: "booking",
        full_name: name,
        phone,
        source: "form",
        text: "رزرو مشاوره از صفحه عمومی",
      });
      leadId = created.id;
    }
  }
  try {
    await bookAppointment({
      staffId: slot.staffId,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      leadId,
      name,
      phone,
      notes: sessionNote ? `رزرو متقاضی · ${sessionNote}` : "رزرو متقاضی",
      actor: "متقاضی",
    });
  } catch {
    return json({ error: "این زمان دیگر آزاد نیست" }, 409);
  }
  return json({ ok: true }, 201);
}
