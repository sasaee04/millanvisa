import { isUuid, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { getCase, getDocumentBytes, getLead } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { recordInScope } from "@/lib/access";
import { currentAccess } from "@/lib/access_context";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی مدارک را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const doc = await getDocumentBytes(id);
    if (!doc) return json({ error: "مدرک پیدا نشد" }, 404);
    const item = doc.case_id ? await getCase(doc.case_id) : null;
    const lead = doc.lead_id ? await getLead(doc.lead_id) : item?.lead_id ? await getLead(item.lead_id) : null;
    const access = currentAccess();
    const wide = !access || access.owner || access.adminPanel || access.dataScope === "all";
    if (!wide && !(await recordInScope({ assigneeId: lead?.assignee_id, ownerName: item?.owner_name ?? lead?.owner_name }))) {
      return json({ error: "این مدرک در دامنه دسترسی شما نیست" }, 403);
    }
    if (!wide && !lead && !item) return json({ error: "این مدرک در دامنه دسترسی شما نیست" }, 403);
    const bytes = Buffer.from(doc.bytes);
    return new Response(bytes, {
      headers: {
        "content-type": doc.mime,
        "content-disposition": `inline; filename="${encodeURIComponent(doc.filename)}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });
}
