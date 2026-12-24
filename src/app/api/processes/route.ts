import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can, canAction } from "@/lib/access_check";
import { publishedStages } from "@/lib/access";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") && !can(role, "booking") && !canAction("processes", "view")) return json({ error: "دسترسی فرایندها را ندارید" }, 403);
    const url = new URL(request.url);
    const service = url.searchParams.get("service");
    const stages = await publishedStages(service);
    const leads = await sql<{ stage: string; n: number; sla: number }>(
      `select stage,
              count(*)::int as n,
              count(*) filter (where sla_due_at is not null and sla_due_at < now() and stage not in ('approved','lost'))::int as sla
       from leads
       group by stage`,
    );
    const byStage = new Map(leads.map((row) => [row.stage, row]));
    const steps = stages.map((stage) => ({
      id: stage.id,
      label: stage.label,
      hint: stage.hint,
      href: stage.href || "/pipeline",
      role: stage.role,
      slaHours: stage.slaHours,
      count: byStage.get(stage.id)?.n ?? 0,
      sla: byStage.get(stage.id)?.sla ?? 0,
    }));
    const process = await sqlOne<{ name: string; process_key: string; published_version: number | null }>(
      "select name, process_key, published_version from process_defs where is_default = true limit 1",
    );
    return json({ steps, stages, process, role });
  });
}
