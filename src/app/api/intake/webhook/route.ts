import { json } from "@/lib/auth";
import { createLeadFromIntake } from "@/lib/os";
import { runAutomations } from "@/lib/automation";
import { storeInbox } from "@/lib/whatsapp";

export async function POST(request: Request) {
  const expected = process.env.INTAKE_WEBHOOK_TOKEN?.trim() ?? "";
  const got = request.headers.get("x-milan-token") ?? "";
  if (!expected || got !== expected) return json({ error: "توکن وب‌هوک نادرست است" }, 401);
  const contentType = request.headers.get("content-type") ?? "";
  let body: Record<string, unknown> | null = null;
  if (contentType.includes("application/json")) {
    body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  } else {
    const form = await request.formData().catch(() => null);
    if (form) {
      body = {};
      for (const [key, value] of form.entries()) body[key] = String(value);
    }
  }
  if (!body) return json({ error: "بدنه نامعتبر" }, 400);
  const lead = await createLeadFromIntake({
    channel: "webhook",
    full_name: body.full_name ? String(body.full_name) : undefined,
    phone: body.phone ? String(body.phone) : undefined,
    text: body.text ? String(body.text) : undefined,
    source: body.source ? String(body.source) : "form",
    utm_source: body.utm_source ? String(body.utm_source) : undefined,
    utm_medium: body.utm_medium ? String(body.utm_medium) : undefined,
    utm_campaign: body.utm_campaign ? String(body.utm_campaign) : undefined,
    utm_content: body.utm_content ? String(body.utm_content) : undefined,
  });
  const channel = String(body.channel ?? body.source ?? "webhook");
  if (["sms", "email", "whatsapp", "telegram"].includes(channel) && body.text) {
    await storeInbox({
      channel,
      direction: "in",
      peer: body.phone ? String(body.phone) : body.email ? String(body.email) : null,
      leadId: lead.id,
      body: String(body.text),
    });
  }
  await runAutomations("lead_created");
  return json({ ok: true, lead }, 201);
}
