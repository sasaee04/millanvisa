import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { addDue, listDues, queueDueReminders } from "@/lib/dues";
import { writeAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const dues = await listDues();
    const contracts = await sql("select id, code, title, status, is_sample from contracts order by created_at desc limit 40");
    const leads = await sql("select id, full_name, is_sample from leads order by full_name limit 80");
    const horizon = Date.now() + 60 * 86400000;
    const radar = dues.filter((row) => {
      const due = new Date(String((row as { due_at: string }).due_at)).getTime();
      return (row as { status: string }).status === "open" && due <= horizon;
    });
    return json({ dues, radar, contracts, leads, windowDays: 60 });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      action?: string;
      leadId?: string;
      kind?: string;
      title?: string;
      dueAt?: string;
      notes?: string;
    } | null;
    if (body?.action === "remind") {
      const queued = await queueDueReminders(staffActor(staff), 60);
      await writeAudit({ actor: staffActor(staff), action: "remind", entity: "legal_dues", summary: `${queued} یادآوری سررسید وارد صف تأیید شد` });
      return json({ queued });
    }
    if (!body?.title || !body.dueAt || !body.kind) return json({ error: "عنوان، نوع و تاریخ سررسید لازم است" }, 400);
    const id = await addDue({ leadId: body.leadId, kind: body.kind, title: body.title, dueAt: body.dueAt, notes: body.notes });
    return json({ id }, 201);
  });
}
