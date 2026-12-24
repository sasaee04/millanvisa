import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { createPayLink } from "@/lib/payments";
import { publicOrigin } from "@/lib/origin";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "finance") && !can(role, "crm")) return json({ error: "دسترسی ساخت لینک پرداخت را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { invoiceId?: string; installmentId?: string; gateway?: "zarinpal" | "idpay" } | null;
    const invoice = await sqlOne<{ id: string; total_eur: number; paid_eur: number }>(
      "select id, total_eur, paid_eur from invoices where id = $1",
      [body?.invoiceId ?? ""],
    );
    if (!invoice) return json({ error: "فاکتور پیدا نشد" }, 404);
    let amount = Math.max(0, Number(invoice.total_eur) - Number(invoice.paid_eur));
    if (body?.installmentId) {
      const installment = await sqlOne<{ amount_eur: number }>("select amount_eur from installments where id = $1", [body.installmentId]);
      if (installment) amount = Number(installment.amount_eur);
    }
    if (amount <= 0) return json({ error: "مانده‌ای برای پرداخت نیست" }, 400);
    const origin = publicOrigin(request);
    const link = await createPayLink({
      invoiceId: invoice.id,
      installmentId: body?.installmentId ?? null,
      gateway: body?.gateway === "idpay" ? "idpay" : "zarinpal",
      amountEur: amount,
      origin,
    });
    return json(link);
  });
}
