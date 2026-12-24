import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { runAutomations } from "@/lib/automation";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (role === "viewer") return json({ skipped: true, results: [], reminders: 0, backup: false });
    const { draftDueReminders } = await import("@/lib/booking");
    const { maybeDailyBackup } = await import("@/lib/backup");
    const reminders = await draftDueReminders();
    const { queueDueReminders } = await import("@/lib/dues");
    const legalReminders = await queueDueReminders("سامانه", 60).catch(() => 0);
    const backup = await maybeDailyBackup();
    if (!can(role, "automation")) return json({ skipped: true, results: [], reminders, legalReminders, backup });
    const row = await sqlOne<{ last_automation_at: string | null }>("select last_automation_at from app_settings where id = 1");
    const last = row?.last_automation_at ? new Date(row.last_automation_at).getTime() : 0;
    if (Date.now() - last < 15 * 60 * 1000) return json({ skipped: true, results: [], reminders, backup });
    const results = await runAutomations();
    await sql("update app_settings set last_automation_at = now() where id = 1");
    return json({ skipped: false, results, reminders, backup });
  });
}
