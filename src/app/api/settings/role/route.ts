import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ROLES } from "@/lib/roles";
import { staffAccess } from "@/lib/os";

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم می‌تواند نقش را عوض کند" }, 403);
    const body = (await request.json().catch(() => null)) as { role?: string } | null;
    const role = String(body?.role ?? "");
    if (!ROLES.some((item) => item.id === role)) return json({ error: "نقش نامعتبر" }, 400);
    const preview = role === "admin" ? null : role;
    await sql("update staff_members set preview_role = $1 where lower(email) = lower($2)", [preview, staff.email]);
    return json({ role });
  });
}
