import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { listLeads } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can, canAction } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") || !canAction("leads", "export")) return json({ error: "دسترسی خروجی را ندارید" }, 403);
    const leads = await listLeads();
    const header = "code,full_name,phone,source,service,country,stage,score,heat,utm_source,utm_campaign";
    const rows = leads.map((lead) =>
      [lead.code, lead.full_name, lead.phone ?? "", lead.source, lead.service ?? "", lead.country ?? "", lead.stage, lead.score ?? "", lead.heat ?? "", "", ""]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    return new Response([header, ...rows].join("\n"), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": "attachment; filename=milan-visa-leads.csv",
        "cache-control": "private, no-store",
      },
    });
  });
}
