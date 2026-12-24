import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { staffAccess } from "@/lib/os";
import { exportBackup, restoreBackup, saveScheduledBackup } from "@/lib/backup";
import { writeAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم پشتیبان می‌گیرد" }, 403);
    const payload = await exportBackup();
    await writeAudit({ actor: staffActor(staff), action: "export", entity: "backup", summary: "خروجی JSON گرفته شد" });
    return new Response(JSON.stringify(payload), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": "attachment; filename=milan-visa-backup.json",
        "cache-control": "private, no-store",
      },
    });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم بازیابی می‌کند" }, 403);
    const body = (await request.json().catch(() => null)) as { action?: string; backup?: { tables?: Record<string, Record<string, unknown>[]> } } | null;
    if (body?.action === "snapshot") {
      await saveScheduledBackup();
      return json({ ok: true });
    }
    if (!body?.backup?.tables) return json({ error: "فایل پشتیبان نامعتبر است" }, 400);
    await restoreBackup(body.backup, staffActor(staff));
    return json({ ok: true });
  });
}
