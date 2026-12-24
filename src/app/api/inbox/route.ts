import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole, draftOutbox } from "@/lib/os";
import { canAny } from "@/lib/access_check";
import { attachOrCreateLead, sendWhatsAppDemoOrLive, storeInbox } from "@/lib/whatsapp";
import { addActivity } from "@/lib/queries";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "inbox", "marketing"])) return json({ error: "دسترسی صندوق را ندارید" }, 403);
    const url = new URL(request.url);
    const leadId = url.searchParams.get("leadId");
    const messages = leadId
      ? await sql("select * from inbox_messages where lead_id = $1 order by created_at", [leadId])
      : await sql(
          `select m.*, l.full_name as lead_name, l.code as lead_code
           from inbox_messages m left join leads l on l.id = m.lead_id
           order by m.created_at desc limit 120`,
        );
    return json({ messages });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "inbox", "marketing"])) return json({ error: "دسترسی صندوق را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const action = String(body?.action ?? "draft");
    if (action === "simulate_in") {
      const phone = String(body?.phone ?? "").trim();
      const text = String(body?.body ?? "").trim();
      if (!phone || !text) return json({ error: "شماره و متن لازم است" }, 400);
      const lead = await attachOrCreateLead(phone, String(body?.name ?? "واتس‌اپ"), text);
      await storeInbox({ channel: String(body?.channel ?? "whatsapp"), direction: "in", peer: phone, leadId: lead.id, body: text });
      return json({ leadId: lead.id });
    }
    const leadId = body?.leadId ? String(body.leadId) : null;
    const text = String(body?.body ?? "").trim();
    if (!text) return json({ error: "متن لازم است" }, 400);
    const channel = String(body?.channel ?? "whatsapp");
    const peer = body?.phone ? String(body.phone) : null;
    await storeInbox({
      channel,
      direction: "out",
      peer,
      leadId,
      body: text,
      status: "draft",
      templateName: body?.template ? String(body.template) : null,
    });
    await draftOutbox({ channel, recipient: peer, leadId, body: text });
    if (leadId) await addActivity({ leadId, actor: staffActor(staff), kind: channel, channel, direction: "out", summary: "پیش‌نویس پیام در صندوق ثبت شد" });
    return json({ ok: true, needsConfirm: true });
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "inbox", "marketing"])) return json({ error: "دسترسی صندوق را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { id?: string; confirm?: boolean } | null;
    if (!body?.id || !body.confirm) return json({ error: "تأیید ارسال لازم است" }, 400);
    const rows = await sql<{ id: string; channel: string; peer: string | null; body: string; template_name: string | null }>(
      "select id, channel, peer, body, template_name from inbox_messages where id = $1",
      [body.id],
    );
    const item = rows[0];
    if (!item) return json({ error: "پیام پیدا نشد" }, 404);
    if (item.channel === "whatsapp" && item.peer) {
      const sent = await sendWhatsAppDemoOrLive(item.peer, item.body, item.template_name);
      await sql("update inbox_messages set status = $1 where id = $2", [sent.mode === "demo" ? "demo_sent" : sent.ok ? "sent" : "failed", item.id]);
      return json(sent);
    }
    await sql("update inbox_messages set status = 'ready' where id = $1", [item.id]);
    return json({ ok: true, mode: "manual", detail: "ارسال این کانال پس از تأیید در صف ماند." });
  });
}
