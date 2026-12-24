import { json } from "@/lib/auth";
import { withStaff } from "@/lib/api";
import { createLeadFromIntake } from "@/lib/os";
import { storeInbox } from "@/lib/whatsapp";
import { pollTelegramLeads } from "@/lib/channels";
import { runAutomations } from "@/lib/automation";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("poll") === "1") {
    return withStaff(request, async (staff) => {
      const role = await currentRole(staff);
      if (!canAny(role, ["crm", "intake"])) return json({ error: "دسترسی جذب سرنخ را ندارید" }, 403);
      const polled = await pollTelegramLeads();
      const created = [];
      for (const update of polled.updates.slice(0, 10)) {
        const lead = await createLeadFromIntake({
          channel: "telegram",
          full_name: update.from,
          text: update.text,
          source: "telegram",
          utm_source: "telegram",
          utm_medium: "bot",
        });
        await storeInbox({ channel: "telegram", direction: "in", peer: update.from, leadId: lead.id, body: update.text });
        created.push(lead.code);
      }
      if (created.length) await runAutomations("lead_created");
      return json({ mode: polled.mode, created, note: polled.mode === "demo" ? "TELEGRAM_BOT_TOKEN تنظیم نشده؛ حالت نمایشی." : "پیام‌های ربات خوانده شد." });
    });
  }
  const expected = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
  const secret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!expected || secret !== expected) return json({ error: "توکن ربات نادرست است" }, 401);
  const body = (await request.json().catch(() => null)) as { message?: { text?: string; from?: { first_name?: string } } } | null;
  const text = body?.message?.text ?? "";
  if (!text) return json({ ok: true });
  const lead = await createLeadFromIntake({
    channel: "telegram",
    full_name: body?.message?.from?.first_name || "سرنخ تلگرام",
    text,
    source: "telegram",
    utm_source: "telegram",
    utm_medium: "bot",
  });
  await storeInbox({
    channel: "telegram",
    direction: "in",
    peer: body?.message?.from?.first_name || "تلگرام",
    leadId: lead.id,
    body: text,
  });
  await runAutomations("lead_created");
  return json({ ok: true, lead });
}
