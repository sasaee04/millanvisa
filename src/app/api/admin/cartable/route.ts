import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentAccess } from "@/lib/access_context";
import { actOnTask, listCartable } from "@/lib/cartable";
import { can } from "@/lib/access_check";
import { currentRole } from "@/lib/os";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    const access = currentAccess();
    const url = new URL(request.url);
    const all = url.searchParams.get("scope") === "all";
    if (all && !access?.adminPanel) return json({ error: "کارتابل مدیریت فقط برای مدیر سیستم است" }, 403);
    if (!all && !can(role, "crm") && !can(role, "tasks") && !access?.adminPanel) {
      return json({ error: "دسترسی کارتابل را ندارید" }, 403);
    }
    const tasks = await listCartable(all ? "all" : "mine");
    const staffRows = await sql("select id, full_name from staff_members where active = true order by full_name");
    const id = url.searchParams.get("id");
    const history = id ? await sql("select * from cartable_events where task_id = $1 order by created_at desc", [id]) : [];
    return json({ tasks, staff: staffRows, history });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      action?: "approve" | "refer" | "return" | "comment";
      note?: string;
      assigneeId?: string;
    } | null;
    if (!body?.id || !body.action) return json({ error: "اقدام نامعتبر است" }, 400);
    const result = await actOnTask({
      id: body.id,
      action: body.action,
      note: body.note,
      assigneeId: body.assigneeId,
      actor: staffActor(staff),
    });
    if (!result.ok) return json({ error: result.error }, 403);
    return json(result);
  });
}
