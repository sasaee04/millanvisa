import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی پرونده‌ها را ندارید" }, 403);
    return json({ cases: await listCases() });
  });
}
