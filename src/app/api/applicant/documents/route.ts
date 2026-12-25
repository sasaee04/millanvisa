import { randomUUID } from "node:crypto";
import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { sql } from "@/lib/db";
import { getCaseByLead, listChecklist, listDocuments } from "@/lib/queries";
import { openCaseForLead } from "@/lib/case_open";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX = 8 * 1024 * 1024;

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const item = (await getCaseByLead(account.lead_id!)) ?? (await openCaseForLead(account.lead_id!, "پذیرش متقاضی"));
  if (!item) return json({ documents: [], checklist: [], case: null });
  return json({ case: item, documents: await listDocuments(item.id), checklist: await listChecklist(item.id) });
}

export async function POST(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const item = (await getCaseByLead(account.lead_id!)) ?? (await openCaseForLead(account.lead_id!, "پذیرش متقاضی"));
  if (!item) return json({ error: "ابتدا درخواست را ثبت کنید" }, 400);
  const form = await request.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "other").slice(0, 40);
  if (!(file instanceof File)) return json({ error: "فایل لازم است" }, 400);
  if (!ALLOWED.has(file.type)) return json({ error: "فقط عکس یا PDF پذیرفته می‌شود" }, 400);
  if (file.size > MAX) return json({ error: "حجم فایل باید کمتر از ۸ مگابایت باشد" }, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  await sql(
    `insert into documents (id, case_id, lead_id, kind, filename, mime, bytes, size_bytes, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,false)`,
    [id, item.id, account.lead_id, kind, file.name.slice(0, 180), file.type, bytes, file.size],
  );
  return json({ id }, 201);
}
