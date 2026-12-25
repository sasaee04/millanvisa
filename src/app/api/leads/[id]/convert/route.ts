import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { convertLead } from "@/lib/intake_public";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";
import { getLead } from "@/lib/queries";
import { recordInScope } from "@/lib/access";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی تبدیل مخاطب را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const lead = await getLead(id);
    if (!lead) return json({ error: "سرنخ پیدا نشد" }, 404);
    if (!(await recordInScope({ assigneeId: lead.assignee_id, ownerName: lead.owner_name }))) {
      return json({ error: "این سرنخ در دامنه دسترسی شما نیست" }, 403);
    }
    const body = (await request.json().catch(() => null)) as { to_stage?: "applicant" | "customer" } | null;
    const result = await convertLead(id, body?.to_stage, staffActor(staff));
    if (!result.ok) return json({ error: result.error }, 400);
    let relatedCase = null;
    if (result.lifecycle_stage === "customer") {
      const { openCaseForLead } = await import("@/lib/case_open");
      relatedCase = await openCaseForLead(id, staffActor(staff));
    }
    return json({ ...result, case: relatedCase });
  });
}
