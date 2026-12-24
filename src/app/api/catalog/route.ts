import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { listCatalog } from "@/lib/intake_public";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی کاتالوگ را ندارید" }, 403);
    const requests = await sql(
      `select r.tracking_code, r.process_name, r.status, r.stage_label, r.created_at, r.is_sample, l.full_name, l.lifecycle_stage
       from service_requests r
       left join leads l on l.id = r.lead_id
       order by r.created_at desc
       limit 40`,
    );
    return json({ services: await listCatalog(false), requests });
  });
}
