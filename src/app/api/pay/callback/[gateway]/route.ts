import { json } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { recordVerifiedPayment, verifyIdpay, verifyZarinpal } from "@/lib/payments";
import { rateLimit } from "@/lib/gemini";
import { clientAddress, isLinkToken } from "@/lib/link_token";

export async function GET(request: Request, context: { params: Promise<{ gateway: string }> }) {
  const { gateway } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? url.searchParams.get("order_id") ?? "";
  if (!isLinkToken(token)) return json({ error: "پرداخت پیدا نشد" }, 404);
  const ip = clientAddress(request);
  if (!rateLimit(`pay-callback:${ip}`, 30, 10 * 60 * 1000)) return json({ error: "تعداد درخواست زیاد است" }, 429);
  const intent = await sqlOne<{ token: string; amount_irr: number; authority: string | null; gateway: string; status: string; expires_at: string | null }>(
    "select token, amount_irr, authority, gateway, status, expires_at from payment_intents where token = $1",
    [token],
  );
  if (!intent) return json({ error: "پرداخت پیدا نشد" }, 404);
  if (intent.status !== "paid" && intent.expires_at && new Date(intent.expires_at).getTime() < Date.now()) {
    return json({ error: "مهلت این لینک پرداخت تمام شده است" }, 410);
  }
  if (gateway === "zarinpal") {
    const authority = url.searchParams.get("Authority") ?? intent.authority ?? "";
    const status = url.searchParams.get("Status");
    if (status && status !== "OK") return json({ error: "پرداخت زرین‌پال ناموفق بود" }, 400);
    const ref = await verifyZarinpal(authority, Number(intent.amount_irr));
    if (!ref) return json({ error: "تأیید زرین‌پال انجام نشد" }, 400);
    await recordVerifiedPayment(intent.token, ref, "زرین‌پال");
    return Response.redirect(new URL(`/pay/${intent.token}?ok=1`, url.origin));
  }
  if (gateway === "idpay") {
    const id = url.searchParams.get("id") ?? intent.authority ?? "";
    const ref = await verifyIdpay(id, intent.token);
    if (!ref) return json({ error: "تأیید آیدی‌پی انجام نشد" }, 400);
    await recordVerifiedPayment(intent.token, ref, "آیدی‌پی");
    return Response.redirect(new URL(`/pay/${intent.token}?ok=1`, url.origin));
  }
  return json({ error: "درگاه نامعتبر" }, 400);
}

export async function POST(request: Request, context: { params: Promise<{ gateway: string }> }) {
  return GET(request, context);
}
