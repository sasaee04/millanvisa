import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { writeAudit } from "./audit";
import { newLinkToken } from "./link_token";

export function zarinpalLive() {
  return Boolean(process.env.ZARINPAL_MERCHANT_ID?.trim());
}

export function idpayLive() {
  return Boolean(process.env.IDPAY_API_KEY?.trim());
}

async function irrRate() {
  const row = await sqlOne<{ eur_irr_rate: number }>("select eur_irr_rate from app_settings where id = 1");
  return Number(row?.eur_irr_rate ?? 700000);
}

export async function createPayLink(input: {
  invoiceId: string;
  installmentId?: string | null;
  gateway: "zarinpal" | "idpay";
  amountEur: number;
  origin: string;
}) {
  const invoice = await sqlOne<{ total_eur: number; paid_eur: number }>("select total_eur, paid_eur from invoices where id = $1", [input.invoiceId]);
  const remain = Math.max(0, Number(invoice?.total_eur ?? 0) - Number(invoice?.paid_eur ?? 0));
  if (remain <= 0) throw new Error("این فاکتور مانده‌ای برای پرداخت ندارد");
  if (input.installmentId) {
    const installment = await sqlOne<{ status: string }>("select status from installments where id = $1", [input.installmentId]);
    if (installment?.status === "paid") throw new Error("این قسط قبلاً پرداخت شده است");
  }
  const amountEur = Math.min(Math.max(0, Math.round(input.amountEur)), remain);
  if (amountEur <= 0) throw new Error("مانده‌ای برای پرداخت نیست");
  const token = newLinkToken();
  const rate = await irrRate();
  const amountIrr = Math.max(10000, Math.round(amountEur * rate));
  const id = randomUUID();
  await sql(
    `insert into payment_intents (id, token, invoice_id, installment_id, gateway, amount_eur, amount_irr, status, expires_at, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,'pending', now() + interval '7 days', false)`,
    [id, token, input.invoiceId, input.installmentId ?? null, input.gateway, amountEur, amountIrr],
  );
  const live = input.gateway === "zarinpal" ? zarinpalLive() : idpayLive();
  if (!live) {
    return { token, mode: "demo" as const, url: `/pay/${token}`, amountIrr };
  }
  const callback = `${input.origin}/api/pay/callback/${input.gateway}?token=${encodeURIComponent(token)}`;
  if (input.gateway === "zarinpal") {
    const response = await fetch("https://api.zarinpal.com/pg/v4/payment/request.json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        merchant_id: process.env.ZARINPAL_MERCHANT_ID,
        amount: amountIrr,
        callback_url: callback,
        description: `فاکتور میلان ویزا ${input.invoiceId.slice(0, 8)}`,
      }),
    });
    const payload = (await response.json()) as { data?: { authority?: string; code?: number } };
    const authority = payload.data?.authority;
    if (!authority) throw new Error("درگاه زرین‌پال درخواست را نپذیرفت");
    await sql("update payment_intents set authority = $1 where id = $2", [authority, id]);
    return { token, mode: "live" as const, url: `https://www.zarinpal.com/pg/StartPay/${authority}`, amountIrr };
  }
  const response = await fetch("https://api.idpay.ir/v1.1/payment", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-API-KEY": process.env.IDPAY_API_KEY ?? "",
    },
    body: JSON.stringify({
      order_id: token,
      amount: amountIrr,
      callback,
      desc: "پرداخت فاکتور میلان ویزا",
    }),
  });
  const payload = (await response.json()) as { id?: string; link?: string };
  if (!payload.link) throw new Error("درگاه آیدی‌پی درخواست را نپذیرفت");
  await sql("update payment_intents set authority = $1 where id = $2", [payload.id ?? null, id]);
  return { token, mode: "live" as const, url: payload.link, amountIrr };
}

export async function recordVerifiedPayment(token: string, ref: string, actor: string) {
  const intent = await sqlOne<{
    id: string;
    invoice_id: string;
    installment_id: string | null;
    amount_eur: number;
    gateway: string;
    status: string;
    expires_at: string | null;
  }>("select * from payment_intents where token = $1", [token]);
  if (!intent) throw new Error("پرداخت پیدا نشد");
  if (intent.status === "paid") return intent;
  if (intent.expires_at && new Date(intent.expires_at).getTime() < Date.now()) throw new Error("مهلت این لینک پرداخت تمام شده است");
  const invoice = await sqlOne<{ total_eur: number; paid_eur: number }>("select total_eur, paid_eur from invoices where id = $1", [intent.invoice_id]);
  const remain = Math.max(0, Number(invoice?.total_eur ?? 0) - Number(invoice?.paid_eur ?? 0));
  if (remain <= 0) {
    await sql("update payment_intents set status = 'paid', verified_at = now() where id = $1", [intent.id]);
    return intent;
  }
  const applied = Math.min(Number(intent.amount_eur), remain);
  await sql("update payment_intents set status = 'paid', verified_at = now(), authority = coalesce(authority, $1) where id = $2", [ref, intent.id]);
  await sql(
    "insert into payments (id, invoice_id, amount_eur, method, note, gateway, gateway_ref, installment_id, is_sample) values ($1,$2,$3,$4,$5,$6,$7,$8,false)",
    [randomUUID(), intent.invoice_id, applied, intent.gateway, `پرداخت ${intent.gateway}`, intent.gateway, ref, intent.installment_id],
  );
  await sql(
    `update invoices set paid_eur = paid_eur + $1,
     status = case when paid_eur + $1 >= total_eur then 'paid' else 'partial' end
     where id = $2`,
    [applied, intent.invoice_id],
  );
  if (intent.installment_id) await sql("update installments set status = 'paid' where id = $1", [intent.installment_id]);
  await writeAudit({
    actor,
    action: "pay",
    entity: "invoices",
    entityId: intent.invoice_id,
    summary: `پرداخت ${intent.amount_eur} یورو از ${intent.gateway} ثبت شد`,
    after: { ref, token },
  });
  return intent;
}

export async function verifyZarinpal(authority: string, amountIrr: number) {
  const response = await fetch("https://api.zarinpal.com/pg/v4/payment/verify.json", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      merchant_id: process.env.ZARINPAL_MERCHANT_ID,
      amount: amountIrr,
      authority,
    }),
  });
  const payload = (await response.json()) as { data?: { code?: number; ref_id?: number } };
  const code = payload.data?.code;
  if (code !== 100 && code !== 101) return null;
  return String(payload.data?.ref_id ?? authority);
}

export async function verifyIdpay(id: string, orderId: string) {
  const response = await fetch("https://api.idpay.ir/v1.1/payment/verify", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-API-KEY": process.env.IDPAY_API_KEY ?? "",
    },
    body: JSON.stringify({ id, order_id: orderId }),
  });
  const payload = (await response.json()) as { status?: number; track_id?: number };
  if (payload.status !== 100 && payload.status !== 101) return null;
  return String(payload.track_id ?? id);
}
