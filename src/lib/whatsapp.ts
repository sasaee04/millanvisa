import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { createLeadFromIntake } from "./os";
import { normalizePhone } from "./format";
import { notifyStaff } from "./push";

export function whatsappLive() {
  return Boolean(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
}

export async function attachOrCreateLead(phone: string, name: string, text: string) {
  let normalized = normalizePhone(phone) || phone;
  const digits = normalized.replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length >= 12) normalized = `0${digits.slice(2)}`;
  const existing = await sqlOne<{ id: string; full_name: string }>(
    `select id, full_name from leads
     where phone = $1 or phone = $2 or regexp_replace(coalesce(phone, ''), '\\D', '', 'g') = $3
     order by updated_at desc limit 1`,
    [normalized, digits.startsWith("0") ? `98${digits.slice(1)}` : digits, digits],
  );
  if (existing) return existing;
  const created = await createLeadFromIntake({
    channel: "whatsapp",
    full_name: name || "سرنخ واتس‌اپ",
    phone: normalized,
    text,
    source: "whatsapp",
    utm_source: "whatsapp",
    utm_medium: "cloud_api",
  });
  await notifyStaff("سرنخ جدید واتس‌اپ", created.fullName).catch(() => undefined);
  return { id: created.id, full_name: created.fullName };
}

export async function storeInbox(input: {
  channel: string;
  direction: "in" | "out";
  peer?: string | null;
  leadId?: string | null;
  body: string;
  status?: string;
  templateName?: string | null;
  externalId?: string | null;
}) {
  const id = randomUUID();
  await sql(
    `insert into inbox_messages (id, channel, direction, peer, lead_id, body, status, template_name, external_id, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)`,
    [
      id,
      input.channel,
      input.direction,
      input.peer ?? null,
      input.leadId ?? null,
      input.body.slice(0, 4000),
      input.status ?? (input.direction === "in" ? "received" : "draft"),
      input.templateName ?? null,
      input.externalId ?? null,
    ],
  );
  return id;
}

export async function sendWhatsAppDemoOrLive(phone: string, body: string, templateName?: string | null) {
  if (!whatsappLive()) {
    return { ok: true, mode: "demo" as const, detail: "پیام واتس‌اپ در حالت نمایشی ثبت شد و ارسال نشد." };
  }
  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to: phone.replace(/\D/g, ""),
        type: "template",
        template: { name: templateName, language: { code: "fa" } },
      }
    : {
        messaging_product: "whatsapp",
        to: phone.replace(/\D/g, ""),
        type: "text",
        text: { body },
      };
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok) return { ok: false, mode: "live" as const, detail: "ارسال واتس‌اپ ناموفق بود." };
  return { ok: true, mode: "live" as const, detail: "پیام واتس‌اپ ارسال شد." };
}

export async function ingestWhatsAppPayload(payload: unknown) {
  const data = payload as {
    entry?: { changes?: { value?: { messages?: { from?: string; id?: string; text?: { body?: string } }[]; contacts?: { profile?: { name?: string }; wa_id?: string }[] } }[] }[];
  };
  const created: string[] = [];
  for (const entry of data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      for (const message of value?.messages ?? []) {
        const phone = message.from ?? "";
        const text = message.text?.body ?? "";
        if (!phone || !text) continue;
        const name = value?.contacts?.find((c) => c.wa_id === phone)?.profile?.name ?? "واتس‌اپ";
        if (message.id) {
          const seen = await sqlOne<{ id: string }>("select id from inbox_messages where external_id = $1", [message.id]);
          if (seen) continue;
        }
        const lead = await attachOrCreateLead(phone, name, text);
        await storeInbox({
          channel: "whatsapp",
          direction: "in",
          peer: phone,
          leadId: lead.id,
          body: text,
          externalId: message.id ?? null,
        });
        created.push(lead.id);
      }
    }
  }
  return created;
}
