import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { idpayLive, recordVerifiedPayment, zarinpalLive } from "@/lib/payments";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const intent = await sqlOne<{
    token: string;
    gateway: string;
    amount_eur: number;
    amount_irr: number;
    status: string;
    invoice_id: string;
  }>("select token, gateway, amount_eur, amount_irr, status, invoice_id from payment_intents where token = $1", [token]);
  if (!intent) return json({ error: "لینک پرداخت پیدا نشد" }, 404);
  const invoice = await sqlOne<{ code: string; title: string }>("select code, title from invoices where id = $1", [intent.invoice_id]);
  const live = intent.gateway === "idpay" ? idpayLive() : zarinpalLive();
  return json({ intent, invoice, mode: live ? "live" : "demo" });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "finance") && !can(role, "crm")) return json({ error: "دسترسی ثبت پرداخت نمایشی را ندارید" }, 403);
    const { token } = await context.params;
    const intent = await sqlOne<{ gateway: string; status: string }>("select gateway, status from payment_intents where token = $1", [token]);
    if (!intent) return json({ error: "لینک پرداخت پیدا نشد" }, 404);
    const live = intent.gateway === "idpay" ? idpayLive() : zarinpalLive();
    if (live) return json({ error: "در حالت زنده باید از درگاه بانکی پرداخت شود" }, 400);
    await recordVerifiedPayment(token, `demo-${Date.now()}`, staff.name || "کارشناس");
    return json({ ok: true, mode: "demo" });
  });
}
