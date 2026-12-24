import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isOwnerStaff, staffAccess } from "@/lib/os";
import { sqlOne } from "@/lib/db";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم نقش‌ها را می‌بیند" }, 403);
    const rows = await sql<{ id: string; full_name: string; email: string | null; role: string; is_sample: boolean }>(
      "select id, full_name, email, role, is_sample from staff_members where active = true order by full_name",
    );
    const staffRows = [];
    for (const row of rows) staffRows.push({ ...row, owner: await isOwnerStaff(row.id) });
    return json({ staff: staffRows });
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم نقش را تعیین می‌کند" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; role?: string } | null;
    const role = String(body?.role ?? "");
    const known = role ? await sqlOne<{ id: string }>("select id from access_roles where id = $1", [role]) : null;
    if (!body?.id || !known) return json({ error: "نقش نامعتبر است" }, 400);
    if (await isOwnerStaff(body.id) && role !== "admin") return json({ error: "نقش مالک برنامه همیشه مدیر سیستم است" }, 400);
    await sql("update staff_members set role = $1, preview_role = null where id = $2 and is_sample = false", [role, body.id]);
    return json({ ok: true });
  });
}
