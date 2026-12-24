import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { decideAgentAction, listAgentActions, pendingAgentCount } from "@/lib/agent_queue";
import { currentRole } from "@/lib/os";
import { can, canAction } from "@/lib/access_check";
import { staffActor } from "@/lib/api";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") && !can(role, "automation")) return json({ error: "دسترسی صف تأیید را ندارید" }, 403);
    const url = new URL(request.url);
    if (url.searchParams.get("count") === "1") return json({ pending: await pendingAgentCount() });
    return json({ actions: await listAgentActions(), pending: await pendingAgentCount() });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAction("approvals", "approve")) return json({ error: "دسترسی تأیید اقدام را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; decision?: "approve" | "reject"; draft_message?: string } | null;
    if (!body?.id || (body.decision !== "approve" && body.decision !== "reject")) return json({ error: "تصمیم نامعتبر است" }, 400);
    const result = await decideAgentAction({
      id: body.id,
      decision: body.decision,
      draftMessage: body.draft_message,
      actor: staffActor(staff),
    });
    if (!result.ok) return json({ error: result.error }, 400);
    return json(result);
  });
}
