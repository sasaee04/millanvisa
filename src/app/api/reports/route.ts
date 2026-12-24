import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { managementReports, reportsExcelXml } from "@/lib/reports";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "reports") && role !== "admin") return json({ error: "دسترسی گزارش را ندارید" }, 403);
    const report = await managementReports();
    const url = new URL(request.url);
    if (url.searchParams.get("format") === "excel") {
      return new Response(reportsExcelXml(report), {
        headers: {
          "content-type": "application/vnd.ms-excel; charset=utf-8",
          "content-disposition": "attachment; filename=milan-visa-report.xls",
        },
      });
    }
    return json(report);
  });
}
