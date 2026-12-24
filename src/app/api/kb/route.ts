import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";
import { listKb } from "@/lib/kb";
import { writeAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "kb", "reports"])) return json({ error: "دسترسی پایگاه دانش را ندارید" }, 403);
    const url = new URL(request.url);
    return json({ articles: await listKb(url.searchParams.get("country"), url.searchParams.get("visa")) });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["kb", "crm"])) return json({ error: "دسترسی ویرایش دانش را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const id = randomUUID();
    await sql(
      `insert into kb_articles (id, country, visa_type, title, requirements, documents, timeline, fees, faqs, source_url, sourced, review_note, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,false)`,
      [
        id,
        String(body?.country ?? "spain"),
        String(body?.visa_type ?? "financial"),
        String(body?.title ?? "مقاله جدید").slice(0, 160),
        String(body?.requirements ?? ""),
        String(body?.documents ?? ""),
        String(body?.timeline ?? ""),
        String(body?.fees ?? "نمونه/نیاز به تأیید"),
        JSON.stringify(body?.faqs ?? []),
        body?.source_url ? String(body.source_url) : null,
        Boolean(body?.sourced),
        body?.sourced ? null : "نمونه/نیاز به تأیید",
      ],
    );
    await writeAudit({ actor: staffActor(staff), action: "create", entity: "kb_articles", entityId: id, summary: "مقاله دانش ساخته شد" });
    return json({ id }, 201);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["kb", "crm"])) return json({ error: "دسترسی ویرایش دانش را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const id = String(body?.id ?? "");
    const before = await sql("select * from kb_articles where id = $1", [id]);
    await sql(
      `update kb_articles set title = $1, requirements = $2, documents = $3, timeline = $4, fees = $5,
       sourced = $6, review_note = $7, source_url = $8, updated_at = now() where id = $9`,
      [
        String(body?.title ?? ""),
        String(body?.requirements ?? ""),
        String(body?.documents ?? ""),
        String(body?.timeline ?? ""),
        String(body?.fees ?? ""),
        Boolean(body?.sourced),
        body?.sourced ? null : "نمونه/نیاز به تأیید",
        body?.source_url ? String(body.source_url) : null,
        id,
      ],
    );
    await writeAudit({
      actor: staffActor(staff),
      action: "update",
      entity: "kb_articles",
      entityId: id,
      summary: "مقاله دانش ویرایش شد",
      before: before[0],
      after: body,
    });
    return json({ ok: true });
  });
}
