import { randomUUID } from "node:crypto";
import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { sql, sqlOne } from "@/lib/db";

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const tickets = await sql(
    "select id, subject, body, status, created_at from support_tickets where lead_id = $1 or account_id = $2 order by created_at desc",
    [account.lead_id, account.id],
  );
  return json({ tickets });
}

export async function POST(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const body = (await request.json().catch(() => null)) as { subject?: string; body?: string; ticket_id?: string; reply?: string } | null;
  if (body?.ticket_id && body.reply) {
    const ticket = await sqlOne<{ id: string }>(
      "select id from support_tickets where id = $1 and (lead_id = $2 or account_id = $3)",
      [body.ticket_id, account.lead_id, account.id],
    );
    if (!ticket) return json({ error: "تیکت پیدا نشد" }, 404);
    await sql("insert into ticket_messages (id, ticket_id, author_name, body) values ($1,$2,$3,$4)", [
      randomUUID(),
      ticket.id,
      account.full_name,
      String(body.reply).slice(0, 2000),
    ]);
    return json({ ok: true });
  }
  const subject = String(body?.subject ?? "").trim().slice(0, 160);
  const text = String(body?.body ?? "").trim().slice(0, 2000);
  if (!subject || !text) return json({ error: "موضوع و متن لازم است" }, 400);
  const id = randomUUID();
  await sql(
    "insert into support_tickets (id, subject, body, status, created_by, lead_id, account_id) values ($1,$2,$3,'open',$4,$5,$6)",
    [id, subject, text, account.full_name, account.lead_id, account.id],
  );
  return json({ id }, 201);
}
