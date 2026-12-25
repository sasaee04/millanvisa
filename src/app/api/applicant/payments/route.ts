import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const invoices = await sql<{ id: string; code: string; title: string; total_eur: number; paid_eur: number; status: string; due_at: string | null }>(
    "select id, code, title, total_eur, paid_eur, status, due_at from invoices where lead_id = $1 order by created_at desc",
    [account.lead_id],
  );
  const payLinks = invoices.length
    ? await sql<{ token: string; invoice_id: string; status: string }>(
        `select token, invoice_id, status from payment_intents
         where invoice_id = any($1::uuid[])
           and (status = 'paid' or expires_at is null or expires_at > now())
         order by created_at desc`,
        [invoices.map((row) => row.id)],
      )
    : [];
  return json({ invoices, payLinks });
}
