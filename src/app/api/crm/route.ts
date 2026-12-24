import { randomUUID } from "node:crypto";
import { staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addActivity } from "@/lib/queries";
import { currentRole, draftOutbox } from "@/lib/os";
import { can } from "@/lib/access_check";

const CHANNELS = new Set(["call", "whatsapp", "sms", "note", "email"]);

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی CRM را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const action = String(body?.action ?? "");
    if (action === "activity") {
      const channel = String(body?.channel ?? "note");
      if (!CHANNELS.has(channel)) return json({ error: "کانال نامعتبر" }, 400);
      const summary = String(body?.summary ?? "").trim();
      if (!summary) return json({ error: "متن فعالیت لازم است" }, 400);
      const leadId = body?.leadId ? String(body.leadId) : null;
      await addActivity({
        leadId,
        actor: staffActor(staff),
        kind: channel,
        channel,
        direction: String(body?.direction ?? "out"),
        summary: summary.slice(0, 1000),
      });
      if (leadId) await sql("update leads set last_touch_at = now(), updated_at = now() where id = $1", [leadId]);
      if ((channel === "sms" || channel === "whatsapp" || channel === "email") && body?.draft) {
        await draftOutbox({
          channel,
          recipient: body?.recipient ? String(body.recipient) : null,
          leadId,
          body: summary,
        });
      }
      return json({ ok: true });
    }
    if (action === "contact") {
      const fullName = String(body?.full_name ?? "").trim();
      if (!fullName) return json({ error: "نام لازم است" }, 400);
      const id = randomUUID();
      await sql(
        "insert into contacts (id, full_name, phone, email, company_id, city, notes, is_sample) values ($1,$2,$3,$4,$5,$6,$7,false)",
        [id, fullName, body?.phone ? String(body.phone) : null, body?.email ? String(body.email) : null, body?.company_id ? String(body.company_id) : null, body?.city ? String(body.city) : "تهران", body?.notes ? String(body.notes) : null],
      );
      return json({ id }, 201);
    }
    if (action === "company") {
      const name = String(body?.name ?? "").trim();
      if (!name) return json({ error: "نام شرکت لازم است" }, 400);
      const id = randomUUID();
      await sql("insert into companies (id, name, city, phone, notes, is_sample) values ($1,$2,$3,$4,$5,false)", [
        id,
        name,
        body?.city ? String(body.city) : "تهران",
        body?.phone ? String(body.phone) : null,
        body?.notes ? String(body.notes) : null,
      ]);
      return json({ id }, 201);
    }
    if (action === "filter") {
      const name = String(body?.name ?? "").trim();
      if (!name) return json({ error: "نام فیلتر لازم است" }, 400);
      const id = randomUUID();
      await sql("insert into saved_filters (id, name, scope, query, is_sample) values ($1,$2,'leads',$3,false)", [
        id,
        name,
        JSON.stringify(body?.query ?? {}),
      ]);
      return json({ id }, 201);
    }
    return json({ error: "اقدام نامعتبر" }, 400);
  });
}
