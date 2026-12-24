import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addActivity, getCase, getLead, listActivities, listAiOutputs, listChecklist, listDocuments } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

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
    const [documents, checklist, activities, outputs] = await Promise.all([
      listDocuments(id),
      listChecklist(id),
      listActivities(undefined, id),
      listAiOutputs(undefined, id),
    ]);
    return json({ case: item, lead, documents, checklist, activities, outputs });
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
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
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: "بدنه نامعتبر است" }, 400);
    const allowed = ["title", "stage", "status_note", "embassy_at", "docs_complete", "docs_deficient", "outcome", "owner_name", "due_at", "companions", "satisfaction_score"];
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const key of allowed) {
      if (key in body) {
        params.push(body[key] === "" ? null : body[key]);
        sets.push(`${key} = $${params.length}`);
      }
    }
    if (!sets.length) return json({ case: item });
    params.push(id);
    sets.push("updated_at = now()", "last_action_at = now()");
    await sql(`update cases set ${sets.join(", ")} where id = $${params.length}`, params);
    await addActivity({ caseId: id, leadId: item.lead_id, actor: staffActor(staff), kind: "case", summary: "پرونده به‌روز شد" });
    return json({ case: await getCase(id) });
  });
}
