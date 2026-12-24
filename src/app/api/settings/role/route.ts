import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sqlOne } from "@/lib/db";
import { ensureAdminSeed } from "@/lib/access";
import { staffAccess } from "@/lib/os";

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم می‌تواند نقش را عوض کند" }, 403);
    const body = (await request.json().catch(() => null)) as { role?: string } | null;
    const role = String(body?.role ?? "");
    await ensureAdminSeed();
    const known = await sqlOne<{ id: string }>("select id from access_roles where id = $1", [role]);
    if (!known) return json({ error: "نقش نامعتبر" }, 400);
    if (access.owner) {
      await sql(
        `update staff_members set preview_role = null, role = 'admin', active = true
         where is_sample = false and (
           ($1 <> '' and identity_sub = $1) or
           ($2 <> '' and lower(email) = $2)
         )`,
        [staff.sub ?? "", staff.email.trim().toLowerCase()],
      );
      return json({ role: "admin" });
    }
    const preview = role === "admin" ? null : role;
    await sql(
      `update staff_members set preview_role = $1
       where is_sample = false and (
         ($2 <> '' and identity_sub = $2) or
         ($3 <> '' and lower(email) = $3)
       )`,
      [preview, staff.sub ?? "", staff.email.trim().toLowerCase()],
    );
    return json({ role });
  });
}
