import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی پرتال را ندارید" }, 403);
    const { leadScopeClause } = await import("@/lib/access");
    const scope = leadScopeClause("l", 1);
    const rows = await sql(
      `select p.token, p.is_sample, l.full_name, l.code, c.title as case_title
       from portal_links p
       left join leads l on l.id = p.lead_id
       left join cases c on c.id = p.case_id
       where true${scope.clause}
       order by p.created_at desc`,
      scope.params,
    );
    return json({ portals: rows });
  });
}
