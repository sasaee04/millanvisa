import { randomUUID } from "node:crypto";
import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { can } from "@/lib/access_check";
import { currentRole } from "@/lib/os";
import { newLinkToken } from "@/lib/link_token";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const quoteOnly = body?.action === "quote_from_lead";
    if (!quoteOnly && !can(role, "finance")) {
      return json({ error: "دسترسی مالی ندارید" }, 403);
    }
    if (quoteOnly && !can(role, "crm")) {
      return json({ error: "دسترسی ساخت پیشنهاد ندارید" }, 403);
    }
    if (body?.action === "pay") {
      const invoiceId = String(body.invoiceId ?? "");
      const amount = Number(body.amount ?? 0);
      if (!invoiceId || amount <= 0) return json({ error: "مبلغ نامعتبر" }, 400);
      await sql("insert into payments (id, invoice_id, amount_eur, method, note, is_sample) values ($1,$2,$3,$4,$5,false)", [
        randomUUID(),
        invoiceId,
        amount,
        String(body.method ?? "transfer"),
        "ثبت کارشناس",
      ]);
      await sql(
        `update invoices set paid_eur = paid_eur + $1,
         status = case when paid_eur + $1 >= total_eur then 'paid' else 'partial' end
         where id = $2`,
        [amount, invoiceId],
      );
      return json({ ok: true });
    }
    if (body?.action === "quote_to_contract") {
      const quoteId = String(body.quoteId ?? "");
      const quote = (await sql<{ id: string; lead_id: string | null; title: string; total_eur: number }>("select id, lead_id, title, total_eur from quotes where id = $1", [quoteId]))[0];
      if (!quote) return json({ error: "پیشنهاد پیدا نشد" }, 404);
      const id = randomUUID();
      const token = newLinkToken();
      const acceptToken = newLinkToken();
      const code = `CT-${Date.now().toString().slice(-4)}`;
      await sql(
        "insert into contracts (id, code, quote_id, lead_id, title, status, accept_token, body, is_sample) values ($1,$2,$3,$4,$5,'sent',$6,$7,false)",
        [id, code, quote.id, quote.lead_id, `قرارداد ${quote.title}`, acceptToken, "خدمات مورد توافق. صدور ویزا تضمین نمی‌شود."],
      );
      await sql("update quotes set status = 'accepted' where id = $1", [quote.id]);
      if (quote.lead_id) {
        await sql(
          "insert into portal_links (id, token, lead_id, contract_id, is_sample) values ($1,$2,$3,$4,false)",
          [randomUUID(), token, quote.lead_id, id],
        );
      }
      return json({ id, code, token });
    }
    if (body?.action === "invoice_from_contract") {
      const contractId = String(body.contractId ?? "");
      const contract = (await sql<{ id: string; lead_id: string | null; title: string; quote_id: string | null }>(
        "select id, lead_id, title, quote_id from contracts where id = $1",
        [contractId],
      ))[0];
      if (!contract) return json({ error: "قرارداد پیدا نشد" }, 404);
      const quote = contract.quote_id
        ? (await sql<{ total_eur: number }>("select total_eur from quotes where id = $1", [contract.quote_id]))[0]
        : null;
      const total = quote?.total_eur ?? 0;
      const id = randomUUID();
      const { nextInvoiceCode } = await import("@/lib/queries");
      const code = await nextInvoiceCode();
      await sql(
        "insert into invoices (id, code, lead_id, contract_id, title, status, total_eur, paid_eur, due_at, is_sample) values ($1,$2,$3,$4,$5,'open',$6,0, now() + interval '7 days', false)",
        [id, code, contract.lead_id, contract.id, `فاکتور ${contract.title}`, total],
      );
      await sql("insert into invoice_lines (id, invoice_id, title, amount_eur) values ($1,$2,$3,$4)", [randomUUID(), id, contract.title, total]);
      await sql("insert into installments (id, invoice_id, title, amount_eur, due_at, status) values ($1,$2,'قسط اول',$3, now() + interval '7 days','open')", [
        randomUUID(),
        id,
        Math.round(total / 2) || total,
      ]);
      if (total > 1) {
        await sql("insert into installments (id, invoice_id, title, amount_eur, due_at, status) values ($1,$2,'قسط دوم',$3, now() + interval '21 days','open')", [
          randomUUID(),
          id,
          total - Math.round(total / 2),
        ]);
      }
      return json({ id, code });
    }
    if (body?.action === "overdue_reminders") {
      const { runAutomations } = await import("@/lib/automation");
      const results = await runAutomations("invoice_overdue");
      return json({ results });
    }
    if (body?.action === "quote_from_lead") {
      const leadId = String(body.leadId ?? "");
      const lead = (await sql<{ full_name: string; service: string | null; country: string | null }>("select full_name, service, country from leads where id = $1", [leadId]))[0];
      if (!lead) return json({ error: "سرنخ پیدا نشد" }, 404);
      const price = (await sql<{ title: string; amount_eur: number }>("select title, amount_eur from price_items where service = $1 and country = $2 limit 1", [lead.service, lead.country]))[0];
      const id = randomUUID();
      const code = `QT-${Date.now().toString().slice(-4)}`;
      await sql("insert into quotes (id, code, lead_id, title, status, total_eur, notes, is_sample) values ($1,$2,$3,$4,'draft',$5,$6,false)", [
        id,
        code,
        leadId,
        price?.title ?? `پیشنهاد ${lead.full_name}`,
        price?.amount_eur ?? 0,
        "مبلغ از لیست قیمت نمونه یا صفر تا مدیر تعیین کند",
      ]);
      if (price) await sql("insert into quote_lines (id, quote_id, title, amount_eur) values ($1,$2,$3,$4)", [randomUUID(), id, price.title, price.amount_eur]);
      return json({ id, code });
    }
    return json({ error: "اقدام نامعتبر" }, 400);
  });
}
