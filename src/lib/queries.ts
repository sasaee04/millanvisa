import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import type { Activity, AiOutput, CaseRecord, ChecklistItem, DocumentRow, Lead } from "./types";
import { STAGES } from "./catalog";

export async function listLeads() {
  const { currentAccess } = await import("./access_context");
  const access = currentAccess();
  if (!access || access.dataScope === "all" || access.adminPanel || access.owner) {
    return sql<Lead>("select * from leads order by updated_at desc");
  }
  if (access.dataScope === "team" && access.orgUnitId) {
    return sql<Lead>(
      `select * from leads
       where assignee_id in (select id from staff_members where org_unit_id = $1) or assignee_id is null
       order by updated_at desc`,
      [access.orgUnitId],
    );
  }
  return sql<Lead>(
    `select * from leads
     where assignee_id = $1 or owner_name = $2
     order by updated_at desc`,
    [access.staffId, access.staffName],
  );
}

export async function getLead(id: string) {
  return sqlOne<Lead>("select * from leads where id = $1", [id]);
}

export async function listCases() {
  const { currentAccess } = await import("./access_context");
  const access = currentAccess();
  if (!access || access.dataScope === "all" || access.adminPanel || access.owner) {
    return sql<CaseRecord>("select * from cases order by updated_at desc");
  }
  if (access.dataScope === "team" && access.orgUnitId) {
    return sql<CaseRecord>(
      `select c.* from cases c
       left join leads l on l.id = c.lead_id
       where l.assignee_id in (select id from staff_members where org_unit_id = $1) or l.assignee_id is null
       order by c.updated_at desc`,
      [access.orgUnitId],
    );
  }
  return sql<CaseRecord>(
    `select c.* from cases c
     left join leads l on l.id = c.lead_id
     where l.assignee_id = $1 or c.owner_name = $2 or l.owner_name = $2
     order by c.updated_at desc`,
    [access.staffId, access.staffName],
  );
}

export async function getCase(id: string) {
  return sqlOne<CaseRecord>("select * from cases where id = $1", [id]);
}

export async function getCaseByLead(leadId: string) {
  return sqlOne<CaseRecord>("select * from cases where lead_id = $1 order by created_at desc limit 1", [leadId]);
}

export async function listDocuments(caseId?: string) {
  if (caseId) {
    return sql<DocumentRow>(
      "select id, case_id, lead_id, kind, filename, mime, size_bytes, review_status, review_text, is_sample, created_at from documents where case_id = $1 order by created_at desc",
      [caseId],
    );
  }
  const { leadScopeClause } = await import("./access");
  const scope = leadScopeClause("l", 1);
  if (!scope.clause) {
    return sql<DocumentRow>(
      "select id, case_id, lead_id, kind, filename, mime, size_bytes, review_status, review_text, is_sample, created_at from documents order by created_at desc",
    );
  }
  return sql<DocumentRow>(
    `select d.id, d.case_id, d.lead_id, d.kind, d.filename, d.mime, d.size_bytes, d.review_status, d.review_text, d.is_sample, d.created_at
     from documents d
     left join cases c on c.id = d.case_id
     left join leads l on l.id = coalesce(d.lead_id, c.lead_id)
     where l.id is not null${scope.clause}
     order by d.created_at desc`,
    scope.params,
  );
}

export async function getDocumentBytes(id: string) {
  return sqlOne<{ mime: string; filename: string; bytes: Buffer; case_id: string | null; lead_id: string | null }>(
    "select mime, filename, bytes, case_id, lead_id from documents where id = $1",
    [id],
  );
}

export async function listChecklist(caseId: string) {
  return sql<ChecklistItem>("select * from checklist_items where case_id = $1 order by person_label, item_label", [caseId]);
}

export async function listActivities(leadId?: string, caseId?: string) {
  if (leadId) return sql<Activity>("select * from activities where lead_id = $1 order by created_at desc limit 40", [leadId]);
  if (caseId) return sql<Activity>("select * from activities where case_id = $1 order by created_at desc limit 40", [caseId]);
  return sql<Activity>("select * from activities order by created_at desc limit 30");
}

export async function listAiOutputs(leadId?: string, caseId?: string) {
  if (leadId) return sql<AiOutput>("select * from ai_outputs where lead_id = $1 order by created_at desc limit 20", [leadId]);
  if (caseId) return sql<AiOutput>("select * from ai_outputs where case_id = $1 order by created_at desc limit 20", [caseId]);
  return sql<AiOutput>("select * from ai_outputs order by created_at desc limit 20");
}

export async function addActivity(input: {
  leadId?: string | null;
  caseId?: string | null;
  actor: string;
  kind: string;
  summary: string;
  payload?: unknown;
  channel?: string | null;
  direction?: string | null;
}) {
  await sql(
    "insert into activities (id, lead_id, case_id, actor, kind, summary, payload, channel, direction) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [
      randomUUID(),
      input.leadId ?? null,
      input.caseId ?? null,
      input.actor,
      input.kind,
      input.summary,
      input.payload ?? null,
      input.channel ?? null,
      input.direction ?? null,
    ],
  );
}

async function numberingPattern(kind: "lead" | "case" | "invoice" | "tracking", fallback: string) {
  const row = await sqlOne<{ numbering: { lead?: string; case?: string; invoice?: string; tracking?: string } | string | null }>(
    "select numbering from app_settings where id = 1",
  ).catch(() => null);
  const numbering = typeof row?.numbering === "string" ? JSON.parse(row.numbering) : row?.numbering;
  return numbering?.[kind] || fallback;
}

function applyNumber(pattern: string, n: number, year?: string) {
  return pattern
    .replace("{n}", String(n).padStart(pattern.includes("{year}") ? 4 : 3, "0"))
    .replace("{year}", year ?? "");
}

export async function nextLeadCode() {
  const row = await sqlOne<{ n: string }>("select count(*)::text as n from leads");
  const n = Number(row?.n ?? 0) + 1;
  return applyNumber(await numberingPattern("lead", "MV-L-{n}"), n);
}

export async function nextCaseCode() {
  const row = await sqlOne<{ n: string }>("select count(*)::text as n from cases");
  const n = Number(row?.n ?? 0) + 1;
  return applyNumber(await numberingPattern("case", "MV-{n}"), n);
}

export async function nextInvoiceCode() {
  const row = await sqlOne<{ n: string }>("select count(*)::text as n from invoices");
  const n = Number(row?.n ?? 0) + 1;
  return applyNumber(await numberingPattern("invoice", "INV-{n}"), n);
}

export async function dashboardStats() {
  const leads = await listLeads();
  const cases = await listCases();
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;

  const byStage = STAGES.map((stage) => ({
    id: stage.id,
    label: stage.label,
    count: leads.filter((l) => l.stage === stage.id).length,
  }));

  const sources = Object.entries(
    leads.reduce<Record<string, number>>((acc, lead) => {
      acc[lead.source] = (acc[lead.source] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([id, count]) => ({ id, count }));

  const conversions = STAGES.slice(0, -1).map((stage, index) => {
    const next = STAGES[index + 1];
    const reached = leads.filter((l) => stageIndex(l.stage) >= index).length;
    const nextReached = leads.filter((l) => stageIndex(l.stage) >= index + 1 && l.stage !== "lost").length;
    return {
      from: stage.label,
      to: next.label,
      rate: reached ? Math.round((nextReached / reached) * 100) : 0,
    };
  });

  const timePerStage = STAGES.map((stage) => {
    const inStage = leads.filter((l) => l.stage === stage.id);
    const avg = inStage.length
      ? Math.round(inStage.reduce((sum, l) => sum + (now - new Date(l.stage_entered_at).getTime()) / 86400000, 0) / inStage.length)
      : 0;
    return { id: stage.id, label: stage.label, days: avg };
  });

  const pipelineValue = leads
    .filter((l) => !["lost", "approved"].includes(l.stage))
    .reduce((sum, l) => sum + (l.estimated_value_eur ?? 0), 0);

  const newThisWeek = leads.filter((l) => new Date(l.created_at).getTime() >= weekAgo).length;
  const responded = leads.filter((l) => l.first_response_at);
  const avgFirstResponseHours = responded.length
    ? Math.round(
        (responded.reduce((sum, l) => sum + (new Date(l.first_response_at!).getTime() - new Date(l.created_at).getTime()) / 3600000, 0) /
          responded.length) *
          10,
      ) / 10
    : null;
  const qualified = leads.filter((l) => l.heat === "hot" || l.heat === "warm").length;
  const consulted = leads.filter((l) => stageIndex(l.stage) >= stageIndex("consultation") && l.stage !== "lost").length;
  const contracted = leads.filter((l) => stageIndex(l.stage) >= stageIndex("contract") && l.stage !== "lost").length;
  const overdue = cases.filter((c) => c.due_at && new Date(c.due_at).getTime() < now && c.outcome === "pending").length;
  const decided = cases.filter((c) => c.outcome === "approved" || c.outcome === "refused");
  const approved = decided.filter((c) => c.outcome === "approved").length;
  const deficient = cases.filter((c) => c.docs_deficient).length;
  const docsDays = cases
    .filter((c) => c.contract_signed_at && c.docs_completed_at)
    .map((c) => (new Date(c.docs_completed_at!).getTime() - new Date(c.contract_signed_at!).getTime()) / 86400000);
  const avgDocsDays = docsDays.length ? Math.round(docsDays.reduce((a, b) => a + b, 0) / docsDays.length) : null;
  const satisfaction = cases.filter((c) => c.satisfaction_score);
  const avgSatisfaction = satisfaction.length
    ? Math.round((satisfaction.reduce((s, c) => s + (c.satisfaction_score ?? 0), 0) / satisfaction.length) * 10) / 10
    : null;
  const referrals = leads.filter((l) => l.source === "referral").length;

  return {
    totals: {
      leads: leads.length,
      cases: cases.length,
      newThisWeek,
      pipelineValue,
      overdue,
    },
    kpis: {
      avgFirstResponseHours,
      qualifiedRate: leads.length ? Math.round((qualified / leads.length) * 100) : 0,
      consultRate: leads.length ? Math.round((consulted / leads.length) * 100) : 0,
      contractRate: consulted ? Math.round((contracted / consulted) * 100) : 0,
      avgDocsDays,
      deficientRate: cases.length ? Math.round((deficient / cases.length) * 100) : 0,
      overdue,
      outcomeRate: decided.length ? Math.round((approved / decided.length) * 100) : 0,
      avgSatisfaction,
      referrals,
    },
    byStage,
    sources,
    conversions,
    timePerStage,
    pipelineByStage: STAGES.filter((s) => s.id !== "lost").map((stage) => ({
      label: stage.label,
      value: leads.filter((l) => l.stage === stage.id).reduce((sum, l) => sum + (l.estimated_value_eur ?? 0), 0),
    })),
  };
}

function stageIndex(stage: string) {
  const i = STAGES.findIndex((s) => s.id === stage);
  return i < 0 ? 0 : i;
}

export function leadContext(lead: Lead, extra?: string) {
  return [
    `شناسه: ${lead.code}`,
    `نام: ${lead.full_name}`,
    `تلفن: ${lead.phone ? "[پوشانده]" : "—"}`,
    `ایمیل: ${lead.email ? "[پوشانده]" : "—"}`,
    `منبع: ${lead.source}`,
    `خدمت: ${lead.service ?? "—"}`,
    `کشور: ${lead.country ?? "—"}`,
    `مرحله: ${lead.stage}`,
    `امتیاز: ${lead.score ?? "—"}`,
    `دسته: ${lead.heat ?? "—"}`,
    `سن: ${lead.age ?? "—"}`,
    `تأهل: ${lead.marital_status ?? "—"}`,
    `خانواده: ${lead.family_notes ? "ثبت شده" : "—"}`,
    `شغل: ${lead.occupation ?? "—"}`,
    `درآمد: ${lead.income_note ?? "—"}`,
    `بودجه: ${lead.budget_note ?? "—"}`,
    `سابقه سفر: ${lead.travel_history ?? "—"}`,
    `پاسپورت: ${lead.passport_status ? "وضعیت ثبت شده" : "—"}`,
    `شهر: ${lead.city ?? "—"}`,
    `یادداشت: ${lead.notes ? "یادداشت کارشناس برای مدل خلاصه و پوشانده می‌شود" : "—"}`,
    `اقدام بعدی: ${lead.next_action ?? "—"}`,
    extra ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function caseContext(item: CaseRecord, lead: Lead | null, extra?: string) {
  return [
    `پرونده: ${item.code} | ${item.title}`,
    `خدمت: ${item.service ?? "—"} | کشور: ${item.country ?? "—"}`,
    `مرحله: ${item.stage} | وضعیت: ${item.status_note ?? "—"}`,
    `همراهان: ${item.companions ?? "—"}`,
    `وقت سفارت: ${item.embassy_at ?? "—"}`,
    `مدارک کامل: ${item.docs_complete ? "بله" : "خیر"} | نقص: ${item.docs_deficient ? "بله" : "خیر"}`,
    `مسئول: ${item.owner_name ?? "—"}`,
    lead ? leadContext(lead) : "",
    extra ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}
