import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { dashboardStats, listActivities, listCases, listLeads } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

const EMPTY = {
  stats: {
    totals: { leads: 0, cases: 0, newThisWeek: 0, pipelineValue: 0, overdue: 0 },
    kpis: {
      avgFirstResponseHours: null,
      qualifiedRate: 0,
      consultRate: 0,
      contractRate: 0,
      avgDocsDays: null,
      deficientRate: 0,
      overdue: 0,
      outcomeRate: 0,
      avgSatisfaction: null,
      referrals: 0,
    },
    byStage: [],
    sources: [],
    conversions: [],
    timePerStage: [],
    pipelineByStage: [],
  },
  activities: [],
  leads: [],
  cases: [],
};

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") && !can(role, "reports")) {
      return json(EMPTY);
    }
    if (!can(role, "crm")) {
      const stats = await dashboardStats();
      return json({ stats, activities: [], leads: [], cases: [] });
    }
    const [stats, activities, leads, cases] = await Promise.all([
      dashboardStats(),
      listActivities(),
      listLeads(),
      listCases(),
    ]);
    return json({ stats, activities, leads, cases });
  });
}
