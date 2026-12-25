import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole, listTasks, staleLeads } from "@/lib/os";
import { can, canAny } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    const access = await (await import("@/lib/os")).staffAccess(staff);
    const [tasks, stale, approvals, payments, waiting] = await Promise.all([
      canAny(role, ["crm", "tasks"]) ? listTasks({ today: true }) : Promise.resolve([]),
      can(role, "crm") ? staleLeads(3) : Promise.resolve([]),
      canAny(role, ["automation"]) || role === "admin"
        ? sql("select id, title, status, created_at from agent_actions where status = 'pending_approval' order by created_at desc limit 12")
        : Promise.resolve([]),
      canAny(role, ["finance", "finance_read"])
        ? sql(
            `select i.id, i.code, i.title, i.total_eur, i.paid_eur, i.due_at, l.full_name, l.id as lead_id
             from invoices i left join leads l on l.id = i.lead_id
             where i.total_eur > i.paid_eur
             order by i.due_at nulls last limit 12`,
          )
        : Promise.resolve([]),
      can(role, "crm")
        ? sql(
            `select c.id, c.code, c.title, c.stage, l.full_name
             from cases c left join leads l on l.id = c.lead_id
             where c.stage in ('documents','embassy')
               and ($1::uuid is null or l.assignee_id = $1 or l.assignee_id is null)
             order by c.updated_at desc limit 12`,
            [access.staffId],
          )
        : Promise.resolve([]),
    ]);
    return json({ role, tasks, stale, approvals, payments, waiting });
  });
}
