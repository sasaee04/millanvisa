import { randomUUID } from "node:crypto";
import { isUuid, staffActor, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateGemini } from "@/lib/gemini";
import { CASE_SKILLS, LEAD_SKILLS, SKILLS, type SkillId } from "@/lib/catalog";
import { addActivity, caseContext, getCase, getLead, leadContext, listCases, listChecklist, listDocuments } from "@/lib/queries";
import { buildSkillPrompt, skillMeta } from "@/lib/skills";
import { todayJalali } from "@/lib/format";
import { currentRole } from "@/lib/os";
import { can, canAny } from "@/lib/access_check";

const ALL = new Set<string>(SKILLS.map((s) => s.id));

export async function POST(request: Request) {
  return withStaff(
    request,
    async (staff) => {
      const role = await currentRole(staff);
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const skill = String(body?.skill ?? "") as SkillId;
      if (!ALL.has(skill) || !skillMeta(skill)) return json({ error: "مهارت نامعتبر است" }, 400);
      const marketingSkill = skill === "marketing-content-calendar" || skill === "lead-finding";
      if (marketingSkill && !canAny(role, ["marketing", "crm"])) return json({ error: "دسترسی این مهارت را ندارید" }, 403);
      if (!marketingSkill && !can(role, "crm")) return json({ error: "دسترسی این مهارت را ندارید" }, 403);

      const leadId = typeof body?.leadId === "string" && isUuid(body.leadId) ? body.leadId : null;
      const caseId = typeof body?.caseId === "string" && isUuid(body.caseId) ? body.caseId : null;
      const extra = typeof body?.extra === "string" ? body.extra.slice(0, 4000) : "";
      const lead = leadId ? await getLead(leadId) : null;
      const item = caseId ? await getCase(caseId) : null;
      if (leadId && !lead) return json({ error: "سرنخ پیدا نشد" }, 404);
      if (caseId && !item) return json({ error: "پرونده پیدا نشد" }, 404);
      const { recordInScope } = await import("@/lib/access");
      if (lead && !(await recordInScope({ assigneeId: lead.assignee_id, ownerName: lead.owner_name }))) {
        return json({ error: "این سرنخ در دامنه دسترسی شما نیست" }, 403);
      }
      if (item) {
        const related = item.lead_id ? await getLead(item.lead_id) : lead;
        if (!(await recordInScope({ assigneeId: related?.assignee_id, ownerName: item.owner_name ?? related?.owner_name }))) {
          return json({ error: "این پرونده در دامنه دسترسی شما نیست" }, 403);
        }
      }

      if (skill === "document-review") {
        const consentLead = lead ?? (item?.lead_id ? await getLead(item.lead_id) : null);
        if (!consentLead?.ai_consent) {
          return json({ error: "برای ارسال مدارک به هوش مصنوعی، رضایت آگاهانه متقاضی را در پرونده ثبت کنید." }, 400);
        }
      }

      let context = `امروز: ${todayJalali()}\n`;
      if (lead) context += leadContext(lead, extra) + "\n";
      if (item) {
        const related = item.lead_id ? await getLead(item.lead_id) : lead;
        context += caseContext(item, related, extra) + "\n";
        const [docs, checklist] = await Promise.all([listDocuments(item.id), listChecklist(item.id)]);
        context += `مدارک بارگذاری‌شده: ${docs.map((d) => `${d.kind}:${d.filename}`).join("، ") || "—"}\n`;
        context += `چک‌لیست: ${checklist.map((c) => `${c.person_label}/${c.item_label}:${c.status}`).join(" | ") || "—"}\n`;
      }
      if (!lead && !item) {
        if (skill === "case-status-report") {
          const cases = await listCases();
          context += cases
            .map(
              (c) =>
                `${c.code} | ${c.title} | ${c.stage} | آخرین اقدام ${c.last_action_at ?? "—"} | ${c.status_note ?? "—"} | وقت سفارت: ${c.embassy_at ?? "—"} | مسئول: ${c.owner_name ?? "—"}`,
            )
            .join("\n");
        } else {
          context += extra || "ورودی کارشناس خالی است؛ با فرض ظرفیت هفته‌ای ۱۵ جلسه و خدمات اولویت‌دار سایت پیش‌نویس بساز.";
        }
      } else if (extra && !context.includes(extra)) {
        context += `\n${extra}`;
      }

      if (skill === "lead-scoring" && lead && !lead.service && !lead.income_note && !lead.notes) {
        context += "\nتوجه: فقط نام و شماره موجود است.";
      }

      const { kbGrounding } = await import("@/lib/kb");
      const kb = await kbGrounding(lead?.country ?? item?.country, lead?.service ?? item?.service);
      context += `\nپایگاه دانش:\n${kb}\n`;
      const prompt = buildSkillPrompt(skill, context, kb);
      let images: { mime: string; data: string }[] | undefined;
      if (skill === "document-review" && item) {
        const docs = await sql<{ mime: string; bytes: Buffer; filename: string }>(
          "select mime, bytes, filename from documents where case_id = $1 order by created_at desc limit 6",
          [item.id],
        );
        images = docs
          .filter((d) => d.mime.startsWith("image/") || d.mime === "application/pdf")
          .map((d) => ({ mime: d.mime, data: Buffer.from(d.bytes).toString("base64") }));
        if (!images.length) return json({ error: "برای بررسی، ابتدا اسکن یا عکس مدرک را بارگذاری کنید." }, 400);
      }

      const result = await generateGemini({ ...prompt, images });
      if (!result.ok) return json({ error: result.error, missingKey: result.missingKey ?? false }, result.missingKey ? 503 : 502);

      await sql(
        "insert into ai_outputs (id, lead_id, case_id, skill, model, output_text) values ($1,$2,$3,$4,$5,$6)",
        [randomUUID(), lead?.id ?? item?.lead_id ?? null, item?.id ?? null, skill, result.model, result.text],
      );
      await addActivity({
        leadId: lead?.id ?? item?.lead_id ?? null,
        caseId: item?.id ?? null,
        actor: staffActor(staff),
        kind: "ai",
        summary: `پیش‌نویس ${skillMeta(skill)?.label} ساخته شد`,
      });

      if (skill === "lead-scoring" && lead) {
        const parsed = extractScore(result.text);
        if (parsed) {
          await sql("update leads set score = $1, heat = $2, stage = case when stage = 'new' then 'scored' else stage end, updated_at = now() where id = $3", [
            parsed.score,
            parsed.heat,
            lead.id,
          ]);
        }
      }

      return json({ text: result.text, model: result.model, skill });
    },
    { ai: true },
  );
}

function extractScore(text: string): { score: number | null; heat: string } | null {
  const match = text.match(/\{[\s\S]*"heat"[\s\S]*\}/);
  if (!match) return null;
  try {
    const data = JSON.parse(match[0]) as { score?: number | null; heat?: string };
    const heat = ["hot", "warm", "cold", "unknown"].includes(String(data.heat)) ? String(data.heat) : "unknown";
    const score = typeof data.score === "number" ? Math.max(0, Math.min(100, Math.round(data.score))) : null;
    return { score, heat };
  } catch {
    return null;
  }
}

void LEAD_SKILLS;
void CASE_SKILLS;
