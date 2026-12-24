import { staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createTask, listTasks } from "@/lib/os";
import { addActivity } from "@/lib/queries";

export async function GET(request: Request) {
  return withStaff(request, async () => json({ tasks: await listTasks() }));
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const title = String(body?.title ?? "").trim();
    if (!title) return json({ error: "عنوان لازم است" }, 400);
    const id = await createTask({
      title,
      leadId: body?.leadId ? String(body.leadId) : null,
      dueAt: body?.dueAt ? String(body.dueAt) : null,
      kind: body?.kind ? String(body.kind) : "followup",
    });
    await addActivity({ leadId: body?.leadId ? String(body.leadId) : null, actor: staffActor(staff), kind: "task", summary: `وظیفه «${title}» ساخته شد` });
    return json({ id }, 201);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async () => {
    const body = (await request.json().catch(() => null)) as { id?: string; status?: string } | null;
    if (!body?.id) return json({ error: "شناسه لازم است" }, 400);
    await sql("update tasks set status = $1, completed_at = case when $1 = 'done' then now() else completed_at end where id = $2", [
      body.status ?? "done",
      body.id,
    ]);
    return json({ ok: true });
  });
}
