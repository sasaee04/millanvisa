import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { idpayLive, recordVerifiedPayment, zarinpalLive } from "@/lib/payments";
import { rateLimit } from "@/lib/gemini";
import { clientAddress, isLinkToken } from "@/lib/link_token";

function expired(expiresAt: string | null, status: string) {
  return status !== "paid" && Boolean(expiresAt && new Date(expiresAt).getTime() < Date.now());
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!isLinkToken(token)) return json({ error: "لینک پرداخت نامعتبر است" }, 400);
  const ip = clientAddress(request);
  if (!rateLimit(`pay:${ip}`, 30, 10 * 60 * 1000) || !rateLimit(`pay-token:${token}`, 40, 10 * 60 * 1000)) {
    return json({ error: "تعداد درخواست زیاد است" }, 429);
  }
  const intent = await sqlOne<{
    token: string;
    gateway: string;
    amount_eur: number;
    amount_irr: number;
    status: string;
    invoice_id: string;
    expires_at: string | null;
  }>("select token, gateway, amount_eur, amount_irr, status, invoice_id, expires_at from payment_intents where token = $1", [token]);
  if (!intent) return json({ error: "لینک پرداخت پیدا نشد" }, 404);
  if (expired(intent.expires_at, intent.status)) return json({ error: "مهلت این لینک پرداخت تمام شده است" }, 410);
  const invoice = await sqlOne<{ code: string; title: string }>("select code, title from invoices where id = $1", [intent.invoice_id]);
  const live = intent.gateway === "idpay" ? idpayLive() : zarinpalLive();
  return json({ intent, invoice, mode: live ? "live" : "demo" });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "finance") && !can(role, "crm")) return json({ error: "دسترسی ثبت پرداخت نمایشی را ندارید" }, 403);
    const { token } = await context.params;
    if (!isLinkToken(token)) return json({ error: "لینک پرداخت نامعتبر است" }, 400);
    const intent = await sqlOne<{ gateway: string; status: string; expires_at: string | null }>(
      "select gateway, status, expires_at from payment_intents where token = $1",
      [token],
    );
    if (!intent) return json({ error: "لینک پرداخت پیدا نشد" }, 404);
    if (expired(intent.expires_at, intent.status)) return json({ error: "مهلت این لینک پرداخت تمام شده است" }, 410);
    const live = intent.gateway === "idpay" ? idpayLive() : zarinpalLive();
    if (live) return json({ error: "در حالت زنده باید از درگاه بانکی پرداخت شود" }, 400);
    await recordVerifiedPayment(token, `demo-${Date.now()}`, staff.name || "کارشناس");
    return json({ ok: true, mode: "demo" });
  });
}
