import { isUuid, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { getCase, getLead } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { buildTwin } from "@/lib/twin";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی پرونده‌ها را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const item = await getCase(id);
    if (!item) return json({ error: "پرونده پیدا نشد" }, 404);
    const lead = item.lead_id ? await getLead(item.lead_id) : null;
    const { recordInScope } = await import("@/lib/access");
    if (!(await recordInScope({ assigneeId: lead?.assignee_id, ownerName: item.owner_name ?? lead?.owner_name }))) {
      return json({ error: "این پرونده در دامنه دسترسی شما نیست" }, 403);
    }
    if (!item.lead_id) return json({ error: "این پرونده به مخاطب وصل نیست" }, 400);
    const withAi = new URL(request.url).searchParams.get("ai") === "1";
    return json({ twin: await buildTwin(item.lead_id, { applicant: false, withAi }) });
  });
}
