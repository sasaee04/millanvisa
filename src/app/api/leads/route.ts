import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addActivity, listLeads, nextLeadCode } from "@/lib/queries";
import { normalizePhone } from "@/lib/format";
import { COUNTRIES, SERVICES, SOURCES, STAGES } from "@/lib/catalog";
import { runAutomations } from "@/lib/automation";
import { currentRole } from "@/lib/os";
import { can, canAction } from "@/lib/access_check";

const SOURCES_SET = new Set<string>(SOURCES.map((s) => s.id));
const SERVICES_SET = new Set<string>(SERVICES.map((s) => s.id));
const COUNTRIES_SET = new Set<string>(COUNTRIES.map((s) => s.id));
const STAGES_SET = new Set<string>(STAGES.map((s) => s.id));

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") || !canAction("leads", "view")) return json({ error: "دسترسی سرنخ‌ها را ندارید" }, 403);
    return json({ leads: await listLeads() });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") || !canAction("leads", "create")) return json({ error: "دسترسی سرنخ‌ها را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: "بدنه نامعتبر است" }, 400);
    const fullName = String(body.full_name ?? "").trim();
    if (!fullName) return json({ error: "نام لازم است" }, 400);
    const source = SOURCES_SET.has(String(body.source ?? "form")) ? String(body.source ?? "form") : "form";
    const service = body.service && SERVICES_SET.has(String(body.service)) ? String(body.service) : null;
    const country = body.country && COUNTRIES_SET.has(String(body.country)) ? String(body.country) : null;
    const { stageAllowed } = await import("@/lib/access");
    const requested = String(body.stage ?? "new");
    const stage = (await stageAllowed(requested, service)) ? requested : "new";
    const id = randomUUID();
    const code = await nextLeadCode();
    await sql(
      `insert into leads (
        id, code, full_name, phone, email, source, service, country, stage, age, marital_status, family_notes,
        occupation, income_note, budget_note, travel_history, passport_status, city, notes, owner_name, next_action,
        estimated_value_eur, utm_source, utm_medium, utm_campaign, utm_content, sla_due_at, last_touch_at, is_sample
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26, now() + interval '4 hours', now(), false)`,
      [
        id,
        code,
        fullName.slice(0, 120),
        normalizePhone(String(body.phone ?? "")) || null,
        body.email ? String(body.email).slice(0, 160) : null,
        source,
        service,
        country,
        stage,
        body.age ? Number(body.age) || null : null,
        body.marital_status ? String(body.marital_status).slice(0, 40) : null,
        body.family_notes ? String(body.family_notes).slice(0, 400) : null,
        body.occupation ? String(body.occupation).slice(0, 120) : null,
        body.income_note ? String(body.income_note).slice(0, 200) : null,
        body.budget_note ? String(body.budget_note).slice(0, 200) : null,
        body.travel_history ? String(body.travel_history).slice(0, 200) : null,
        body.passport_status ? String(body.passport_status).slice(0, 80) : null,
        body.city ? String(body.city).slice(0, 80) : "تهران",
        body.notes ? String(body.notes).slice(0, 2000) : null,
        body.owner_name ? String(body.owner_name).slice(0, 80) : staffActor(staff),
        body.next_action ? String(body.next_action).slice(0, 200) : "تماس اول",
        body.estimated_value_eur ? Number(body.estimated_value_eur) || null : null,
        body.utm_source ? String(body.utm_source).slice(0, 80) : source,
        body.utm_medium ? String(body.utm_medium).slice(0, 80) : null,
        body.utm_campaign ? String(body.utm_campaign).slice(0, 80) : null,
        body.utm_content ? String(body.utm_content).slice(0, 80) : null,
      ],
    );
    await sql("insert into stage_history (id, lead_id, from_stage, to_stage) values ($1,$2,$3,$4)", [
      randomUUID(),
      id,
      null,
      stage,
    ]);
    await addActivity({ leadId: id, actor: staffActor(staff), kind: "create", summary: `سرنخ ${fullName} ثبت شد` });
    await runAutomations("lead_created");
    return json({ id, code }, 201);
  });
}
