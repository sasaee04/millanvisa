import { randomUUID } from "node:crypto";
import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addActivity, getCase, getLead, listDocuments } from "@/lib/queries";
import { recordInScope } from "@/lib/access";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX = 8 * 1024 * 1024;

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی مدارک را ندارید" }, 403);
    return json({ documents: await listDocuments() });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی مدارک را ندارید" }, 403);
    const form = await request.formData();
    const file = form.get("file");
    const caseId = String(form.get("caseId") ?? "");
    const kind = String(form.get("kind") ?? "other").slice(0, 40);
    if (!(file instanceof File)) return json({ error: "فایل لازم است" }, 400);
    if (!isUuid(caseId)) return json({ error: "پرونده نامعتبر است" }, 400);
    const item = await getCase(caseId);
    if (!item) return json({ error: "پرونده پیدا نشد" }, 404);
    const lead = item.lead_id ? await getLead(item.lead_id) : null;
    if (!(await recordInScope({ assigneeId: lead?.assignee_id, ownerName: item.owner_name ?? lead?.owner_name }))) {
      return json({ error: "این پرونده در دامنه دسترسی شما نیست" }, 403);
    }
    if (!ALLOWED.has(file.type)) return json({ error: "فقط عکس یا PDF پذیرفته می‌شود" }, 400);
    if (file.size > MAX) return json({ error: "حجم فایل باید کمتر از ۸ مگابایت باشد" }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    const id = randomUUID();
    const filename = file.name.replace(/[^\w.\u0600-\u06FF-]+/g, "_").slice(0, 120) || "scan";
    await sql(
      "insert into documents (id, case_id, lead_id, kind, filename, mime, bytes, size_bytes, is_sample) values ($1,$2,$3,$4,$5,$6,$7,$8,false)",
      [id, caseId, item.lead_id, kind, filename, file.type, bytes, bytes.length],
    );
    await addActivity({
      caseId,
      leadId: item.lead_id,
      actor: staffActor(staff),
      kind: "upload",
      summary: `مدرک ${filename} بارگذاری شد`,
    });
    return json({ id }, 201);
  });
}
