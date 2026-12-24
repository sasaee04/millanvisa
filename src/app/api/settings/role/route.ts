import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ROLES } from "@/lib/roles";

export async function PATCH(request: Request) {
  return withStaff(request, async () => {
    const body = (await request.json().catch(() => null)) as { role?: string } | null;
    const role = String(body?.role ?? "");
    if (!ROLES.some((item) => item.id === role)) return json({ error: "نقش نامعتبر" }, 400);
    await sql("update app_settings set preview_role = $1, updated_at = now() where id = 1", [role]);
    return json({ role });
  });
}
