import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { writeAudit } from "@/lib/audit";
import { listAudit } from "@/lib/audit";

function parse<T>(value: T | string | null, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try { return JSON.parse(value) as T; } catch { return fallback; }
  }
  return value;
}

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const row = await sqlOne<Record<string, unknown>>(
      `select company_name, company_logo, work_hours, holidays, numbering, notify_templates from app_settings where id = 1`,
    );
    return json({
      company_name: row?.company_name ?? "میلان ویزا",
      company_logo: row?.company_logo ?? null,
      work_hours: parse(row?.work_hours as Record<string, string> | string | null, {}),
      holidays: parse(row?.holidays as { date: string; title: string }[] | string | null, []),
      numbering: parse(row?.numbering as Record<string, string> | string | null, {}),
      notify_templates: parse(row?.notify_templates as Record<string, string> | string | null, {}),
      audit: await listAudit(40),
    });
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: "بدنه نامعتبر است" }, 400);
    if (typeof body.company_logo === "string" && body.company_logo.length > 400_000) return json({ error: "لوگو بزرگ است" }, 400);
    await sql(
      `update app_settings set
         company_name = coalesce($1, company_name),
         company_logo = coalesce($2, company_logo),
         work_hours = coalesce($3::jsonb, work_hours),
         holidays = coalesce($4::jsonb, holidays),
         numbering = coalesce($5::jsonb, numbering),
         notify_templates = coalesce($6::jsonb, notify_templates),
         updated_at = now()
       where id = 1`,
      [
        body.company_name ? String(body.company_name).slice(0, 120) : null,
        typeof body.company_logo === "string" ? body.company_logo : null,
        body.work_hours ? JSON.stringify(body.work_hours) : null,
        body.holidays ? JSON.stringify(body.holidays) : null,
        body.numbering ? JSON.stringify(body.numbering) : null,
        body.notify_templates ? JSON.stringify(body.notify_templates) : null,
      ],
    );
    await writeAudit({ actor: staffActor(staff), action: "update", entity: "app_settings", summary: "تنظیمات سامانه ذخیره شد" });
    return json({ ok: true });
  });
}
