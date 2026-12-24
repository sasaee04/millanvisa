import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addActivity, getCase } from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی چک‌لیست را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; status?: string } | null;
    const id = String(body?.id ?? "");
    const status = String(body?.status ?? "");
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    if (!["missing", "received", "reviewed", "issue"].includes(status)) return json({ error: "وضعیت نامعتبر" }, 400);
    const rows = await sql<{ case_id: string }>("update checklist_items set status = $1 where id = $2 returning case_id", [
      status,
      id,
    ]);
    const caseId = rows[0]?.case_id;
    if (!caseId) return json({ error: "مورد پیدا نشد" }, 404);
    const item = await getCase(caseId);
    await addActivity({
      caseId,
      leadId: item?.lead_id,
      actor: staffActor(staff),
      kind: "checklist",
      summary: "وضعیت چک‌لیست تغییر کرد",
    });
    return json({ ok: true });
  });
}
