import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { staffAccess } from "@/lib/os";
import { ROLES } from "@/lib/roles";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم نقش‌ها را می‌بیند" }, 403);
    const rows = await sql("select id, full_name, email, role, is_sample from staff_members where active = true order by full_name");
    return json({ staff: rows });
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم نقش را تعیین می‌کند" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; role?: string } | null;
    const role = String(body?.role ?? "");
    if (!body?.id || !ROLES.some((item) => item.id === role)) return json({ error: "نقش نامعتبر است" }, 400);
    await sql("update staff_members set role = $1, preview_role = null where id = $2 and is_sample = false", [role, body.id]);
    return json({ ok: true });
  });
}
