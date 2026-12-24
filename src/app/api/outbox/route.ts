import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sendSmsDemoOrLive } from "@/lib/integrations";
import { sendTelegram } from "@/lib/channels";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "marketing"])) return json({ error: "دسترسی ارسال ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; confirm?: boolean } | null;
    if (!body?.id || !body.confirm) return json({ error: "تأیید ارسال لازم است" }, 400);
    const rows = await sql<{ id: string; channel: string; recipient: string | null; body: string; status: string }>(
      "select * from outbox where id = $1",
      [body.id],
    );
    const item = rows[0];
    if (!item) return json({ error: "پیش‌نویس پیدا نشد" }, 404);
    if (item.channel === "sms" && item.recipient) {
      const opted = await sql("select id from opt_outs where phone = $1", [item.recipient]);
      if (opted.length) return json({ error: "این شماره از پیامک انصراف داده است" }, 409);
      const sent = await sendSmsDemoOrLive(item.recipient, item.body);
      await sql("update outbox set status = $1 where id = $2", [sent.ok ? (sent.mode === "demo" ? "demo_sent" : "sent") : "failed", item.id]);
      return json(sent);
    }
    if (item.channel === "telegram" && item.recipient) {
      const sent = await sendTelegram(item.recipient, item.body);
      await sql("update outbox set status = $1 where id = $2", [sent.mode === "demo" ? "demo_sent" : sent.ok ? "sent" : "failed", item.id]);
      return json(sent);
    }
    await sql("update outbox set status = 'ready' where id = $1", [item.id]);
    return json({ ok: true, mode: "manual", detail: "ارسال خودکار این کانال انجام نشد. متن آماده کپی یا واتس‌اپ است." });
  });
}
