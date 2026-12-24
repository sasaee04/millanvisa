import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { dashboardStats, listActivities, listCases, listLeads } from "@/lib/queries";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const [stats, activities, leads, cases] = await Promise.all([
      dashboardStats(),
      listActivities(),
      listLeads(),
      listCases(),
    ]);
    return json({ stats, activities, leads, cases });
  });
}
