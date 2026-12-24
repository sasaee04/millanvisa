import { randomUUID } from "node:crypto";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { createPayLink } from "@/lib/payments";
import { publicOrigin } from "@/lib/origin";
import { addActivity, getCase, getLead, listChecklist, listDocuments } from "@/lib/queries";
import { rateLimit } from "@/lib/gemini";
import { clientAddress, isLinkToken } from "@/lib/link_token";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

function limited(request: Request, token: string) {
  const ip = clientAddress(request);
  return !rateLimit(`portal:${ip}`, 30, 10 * 60 * 1000) || !rateLimit(`portal-token:${token}`, 40, 10 * 60 * 1000);
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!isLinkToken(token)) return json({ error: "پیوند نامعتبر" }, 400);
  if (limited(request, token)) return json({ error: "تعداد درخواست زیاد است" }, 429);
  const link = await sqlOne<{ lead_id: string | null; case_id: string | null; contract_id: string | null }>(
    "select lead_id, case_id, contract_id from portal_links where token = $1",
    [token],
  );
  if (!link) return json({ error: "پیوند پیدا نشد" }, 404);
  const lead = link.lead_id ? await getLead(link.lead_id) : null;
  const item = link.case_id ? await getCase(link.case_id) : null;
  const checklist = link.case_id ? await listChecklist(link.case_id) : [];
  const documents = link.case_id ? await listDocuments(link.case_id) : [];
  const contract = link.contract_id
    ? await sqlOne("select code, title, status, body, signer_name, accepted_at from contracts where id = $1", [link.contract_id])
    : null;
  const invoices = link.lead_id
    ? await sql<{ id: string; code: string; title: string; total_eur: number; paid_eur: number; status: string }>(
        "select id, code, title, total_eur, paid_eur, status from invoices where lead_id = $1 order by created_at desc",
        [link.lead_id],
      )
    : [];
  const payLinks = await sql<{ token: string; invoice_id: string; status: string }>(
    `select token, invoice_id, status from payment_intents
     where invoice_id = any($1::uuid[])
       and (status = 'paid' or expires_at is null or expires_at > now())
     order by created_at desc`,
    [invoices.map((row) => row.id)],
  );
  return json({
    lead: lead ? { full_name: lead.full_name, phone: lead.phone, email: lead.email, stage: lead.stage } : null,
    case: item ? { code: item.code, title: item.title, stage: item.stage, status_note: item.status_note } : null,
    checklist,
    documents: documents.map((d) => ({ id: d.id, filename: d.filename, kind: d.kind })),
    contract,
    invoices,
    payLinks,
  });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!isLinkToken(token)) return json({ error: "پیوند نامعتبر" }, 400);
  if (limited(request, token)) return json({ error: "تعداد درخواست زیاد است" }, 429);
  const link = await sqlOne<{ lead_id: string | null; case_id: string | null; contract_id: string | null }>(
    "select lead_id, case_id, contract_id from portal_links where token = $1",
    [token],
  );
  if (!link) return json({ error: "پیوند پیدا نشد" }, 404);
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    if (!link.case_id) return json({ error: "پرونده‌ای برای بارگذاری نیست" }, 400);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "فایل لازم است" }, 400);
    if (!ALLOWED.has(file.type)) return json({ error: "فقط عکس یا PDF پذیرفته می‌شود" }, 400);
    if (file.size > 8 * 1024 * 1024) return json({ error: "حجم فایل زیاد است" }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    const filename = file.name.replace(/[^\w.\u0600-\u06FF-]+/g, "_").slice(0, 120) || "scan";
    await sql(
      "insert into documents (id, case_id, lead_id, kind, filename, mime, bytes, size_bytes, is_sample) values ($1,$2,$3,$4,$5,$6,$7,$8,false)",
      [randomUUID(), link.case_id, link.lead_id, String(form.get("kind") ?? "other").slice(0, 40), filename, file.type, bytes, bytes.length],
    );
    await addActivity({ caseId: link.case_id, leadId: link.lead_id, actor: "متقاضی", kind: "upload", summary: `مدرک ${filename} از صفحه متقاضی بارگذاری شد` });
    return json({ ok: true });
  }
  const bodyPeek = contentType.includes("application/json") ? ((await request.clone().json().catch(() => null)) as { action?: string; invoiceId?: string } | null) : null;
  if (bodyPeek?.action === "pay" && bodyPeek.invoiceId && link.lead_id) {
    const invoice = await sqlOne<{ id: string; total_eur: number; paid_eur: number; lead_id: string | null }>(
      "select id, total_eur, paid_eur, lead_id from invoices where id = $1",
      [bodyPeek.invoiceId],
    );
    if (!invoice || invoice.lead_id !== link.lead_id) return json({ error: "فاکتور پیدا نشد" }, 404);
    const amount = Math.max(0, Number(invoice.total_eur) - Number(invoice.paid_eur));
    const created = await createPayLink({
      invoiceId: invoice.id,
      gateway: "zarinpal",
      amountEur: amount,
      origin: publicOrigin(request),
    });
    return json(created);
  }
  if (!link.contract_id) return json({ error: "قراردادی برای پذیرش نیست" }, 404);
  const body = (await request.json().catch(() => null)) as { signer_name?: string } | null;
  const name = String(body?.signer_name ?? "").trim();
  if (!name) return json({ error: "نام امضاکننده لازم است" }, 400);
  await sql("update contracts set status = 'accepted', accepted_at = now(), signer_name = $1 where id = $2", [name, link.contract_id]);
  return json({ ok: true });
}
