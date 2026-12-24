import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { publishedStages } from "@/lib/access";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const range = from && to ? " and created_at >= $1::date and created_at < ($2::date + interval '1 day')" : "";
    const rangeParams = from && to ? [from, to] : [];
    const stages = await publishedStages(url.searchParams.get("service"));
    const leads = await sql<{ stage: string; n: number; overdue: number; avg_days: number }>(
      `select stage, count(*)::int as n,
              count(*) filter (where sla_due_at is not null and sla_due_at < now() and stage not in ('approved','lost'))::int as overdue,
              coalesce(avg(extract(epoch from (now() - stage_entered_at)) / 86400), 0)::float as avg_days
       from leads where true${range} group by stage`,
      rangeParams,
    );
    const returns = await sqlOne<{ n: number }>(
      `select count(*)::int as n from cartable_events where action = 'return'${from && to ? " and created_at >= $1::date and created_at < ($2::date + interval '1 day')" : ""}`,
      rangeParams,
    );
    const done = await sqlOne<{ n: number }>("select count(*)::int as n from cartable_tasks where status = 'done'");
    const open = await sqlOne<{ n: number }>("select count(*)::int as n from cartable_tasks where status in ('open','returned')");
    const workload = await sql<{ team: string; name: string; n: number }>(
      `select coalesce(u.name, 'بدون واحد') as team, coalesce(s.full_name, r.label, t.role_id, 'بدون مسئول') as name, count(*)::int as n
       from cartable_tasks t
       left join staff_members s on s.id = t.assignee_id
       left join org_units u on u.id = s.org_unit_id
       left join access_roles r on r.id = t.role_id
       where t.status in ('open','returned')
       group by 1, 2 order by n desc`,
    );
    const trend = await sql(
      `select to_char(created_at, 'YYYY-MM') as month, count(*)::int as n
       from leads where true${range} group by 1 order by 1`,
      rangeParams,
    );
    const byStage = new Map(leads.map((row) => [row.stage, row]));
    const matrix = stages.map((stage) => {
      const row = byStage.get(stage.id);
      const count = row?.n ?? 0;
      const overdue = row?.overdue ?? 0;
      return {
        id: stage.id,
        label: stage.label,
        slaHours: stage.slaHours,
        count,
        overdue,
        adherence: count ? Math.round(((count - overdue) / count) * 100) : 100,
        avgDays: Math.round((row?.avg_days ?? 0) * 10) / 10,
        bottleneck: (row?.avg_days ?? 0) > stage.slaHours / 24,
      };
    });
    const total = matrix.reduce((sum, row) => sum + row.count, 0);
    const overdue = matrix.reduce((sum, row) => sum + row.overdue, 0);
    const widgetsRow = await sqlOne<{ report_widgets: string[] | string | null }>("select report_widgets from app_settings where id = 1");
    const widgets = typeof widgetsRow?.report_widgets === "string" ? JSON.parse(widgetsRow.report_widgets) : widgetsRow?.report_widgets;
    const payload = {
      sla: total ? Math.round(((total - overdue) / total) * 100) : 100,
      returns: returns?.n ?? 0,
      done: done?.n ?? 0,
      open: open?.n ?? 0,
      returnRate: (done?.n ?? 0) + (returns?.n ?? 0) ? Math.round(((returns?.n ?? 0) / ((done?.n ?? 0) + (returns?.n ?? 0))) * 100) : 0,
      matrix,
      workload,
      trend,
      widgets: widgets ?? ["sla", "bottleneck", "returns", "workload", "trend"],
    };
    if (url.searchParams.get("format") === "csv") {
      const lines = ["stage,count,overdue,adherence,avg_days", ...matrix.map((row) => `${row.label},${row.count},${row.overdue},${row.adherence},${row.avgDays}`)];
      return new Response(lines.join("\n"), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=milan-visa-process-report.csv",
          "cache-control": "private, no-store",
        },
      });
    }
    return json(payload);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as { widgets?: string[] } | null;
    const widgets = (body?.widgets ?? []).filter((item) => ["sla", "bottleneck", "returns", "workload", "trend"].includes(item));
    await sql("update app_settings set report_widgets = $1::jsonb where id = 1", [JSON.stringify(widgets)]);
    return json({ widgets });
  });
}
