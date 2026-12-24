import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { convertLead } from "@/lib/intake_public";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی تبدیل مخاطب را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const body = (await request.json().catch(() => null)) as { to_stage?: "applicant" | "customer" } | null;
    const result = await convertLead(id, body?.to_stage, staffActor(staff));
    if (!result.ok) return json({ error: result.error }, 400);
    return json(result);
  });
}
