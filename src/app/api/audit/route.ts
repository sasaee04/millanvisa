import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { staffAccess } from "@/lib/os";
import { listAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin" && access.role !== "admin" && access.role !== "sales_manager") {
      return json({ error: "دسترسی گزارش تغییرات را ندارید" }, 403);
    }
    return json({ rows: await listAudit(120) });
  });
}
