import { randomUUID } from "node:crypto";
import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { COUNTRIES, SERVICES, SOURCES, STAGES, labelOf } from "@/lib/catalog";
import { normalizePhone } from "@/lib/format";
import {
  addActivity,
  getCaseByLead,
  getLead,
  listActivities,
  listAiOutputs,
  nextCaseCode,
} from "@/lib/queries";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

const FIELDS = [
  "full_name",
  "phone",
  "email",
  "source",
  "service",
  "country",
  "stage",
  "score",
  "heat",
  "age",
  "marital_status",
  "family_notes",
  "occupation",
  "income_note",
  "budget_note",
  "travel_history",
  "passport_status",
  "city",
  "notes",
  "owner_name",
  "next_action",
  "estimated_value_eur",
  "ai_consent",
  "lost_reason",
  "assignee_id",
  "tags",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
] as const;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی سرنخ‌ها را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const lead = await getLead(id);
    if (!lead) return json({ error: "سرنخ پیدا نشد" }, 404);
    const { recordInScope } = await import("@/lib/access");
    if (!(await recordInScope({ assigneeId: lead.assignee_id, ownerName: lead.owner_name }))) return json({ error: "این سرنخ در دامنه دسترسی شما نیست" }, 403);
    const [activities, outputs, relatedCase] = await Promise.all([
      listActivities(id),
      listAiOutputs(id),
      getCaseByLead(id),
    ]);
    return json({ lead, activities, outputs, relatedCase });
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی سرنخ‌ها را ندارید" }, 403);
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const lead = await getLead(id);
    if (!lead) return json({ error: "سرنخ پیدا نشد" }, 404);
    const { recordInScope } = await import("@/lib/access");
    if (!(await recordInScope({ assigneeId: lead.assignee_id, ownerName: lead.owner_name }))) return json({ error: "این سرنخ در دامنه دسترسی شما نیست" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: "بدنه نامعتبر است" }, 400);

    const next: Record<string, unknown> = {};
    for (const field of FIELDS) {
      if (field in body) next[field] = body[field];
    }
    if (typeof next.phone === "string") next.phone = normalizePhone(next.phone) || null;
    if (typeof next.source === "string" && !SOURCES.some((s) => s.id === next.source)) delete next.source;
    if (typeof next.service === "string" && next.service && !SERVICES.some((s) => s.id === next.service)) delete next.service;
    if (typeof next.country === "string" && next.country && !COUNTRIES.some((s) => s.id === next.country)) delete next.country;
    if (typeof next.stage === "string") {
      const { stageAllowed } = await import("@/lib/access");
      if (!(await stageAllowed(next.stage, lead.service))) delete next.stage;
    }
    if ("ai_consent" in next) next.ai_consent = Boolean(next.ai_consent);
    if ("score" in next) next.score = next.score === null || next.score === "" ? null : Number(next.score);
    if ("age" in next) next.age = next.age === null || next.age === "" ? null : Number(next.age);

    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(next)) {
      params.push(value === "" ? null : value);
      sets.push(`${key} = $${params.length}`);
    }
    if (!sets.length) return json({ lead });
    params.push(id);
    const stageChanged = typeof next.stage === "string" && next.stage !== lead.stage;
    if (stageChanged) {
      sets.push("stage_entered_at = now()");
      if (next.stage === "proposal") sets.push("proposal_sent_at = coalesce(proposal_sent_at, now())");
      if (["qualified", "consultation", "proposal"].includes(String(next.stage))) {
        sets.push("lifecycle_stage = case when lifecycle_stage = 'customer' then lifecycle_stage else 'applicant' end");
      }
      if (["contract", "documents", "embassy", "approved"].includes(String(next.stage))) {
        sets.push("lifecycle_stage = 'customer'");
        sets.push("converted_at = coalesce(converted_at, now())");
      }
    }
    sets.push("updated_at = now()");
    sets.push("last_touch_at = now()");
    if (!lead.first_response_at && (stageChanged || body.mark_responded)) {
      sets.push("first_response_at = now()");
    }
    await sql(`update leads set ${sets.join(", ")} where id = $${params.length}`, params);
    if (stageChanged) {
      const { runAutomations } = await import("@/lib/automation");
      await runAutomations("stage_change");
      await sql("insert into stage_history (id, lead_id, from_stage, to_stage) values ($1,$2,$3,$4)", [
        randomUUID(),
        id,
        lead.stage,
        next.stage,
      ]);
      await addActivity({
        leadId: id,
        actor: staffActor(staff),
        kind: "stage",
        summary: `مرحله از ${labelOf(STAGES, lead.stage)} به ${labelOf(STAGES, String(next.stage))} تغییر کرد`,
      });
      const { openCartableForStage } = await import("@/lib/cartable");
      await openCartableForStage({
        leadId: id,
        stage: String(next.stage),
        service: lead.service,
        title: `کار مرحله ${lead.full_name}`,
      });
      if (["contract", "documents", "embassy", "approved"].includes(String(next.stage))) {
        const existing = await getCaseByLead(id);
        if (!existing) {
          const caseId = randomUUID();
          const code = await nextCaseCode();
          await sql(
            `insert into cases (id, code, lead_id, title, service, country, stage, owner_name, last_action_at, companions, is_sample)
             values ($1,$2,$3,$4,$5,$6,$7,$8,now(),$9,false)`,
            [
              caseId,
              code,
              id,
              `${lead.full_name} — پرونده`,
              (next.service as string) ?? lead.service,
              (next.country as string) ?? lead.country,
              String(next.stage),
              lead.owner_name,
              lead.family_notes,
            ],
          );
        } else {
          await sql("update cases set stage = $1, updated_at = now(), last_action_at = now() where id = $2", [
            next.stage,
            existing.id,
          ]);
        }
      }
    } else {
      await addActivity({ leadId: id, actor: staffActor(staff), kind: "update", summary: "اطلاعات سرنخ به‌روز شد" });
    }
    const updated = await getLead(id);
    const { writeAudit } = await import("@/lib/audit");
    await writeAudit({
      actor: staffActor(staff),
      action: "update",
      entity: "leads",
      entityId: id,
      summary: "سرنخ ویرایش شد",
      before: lead,
      after: updated,
    });
    return json({ lead: updated });
  });
}
