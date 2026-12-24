/**
 * Pure CRM intelligence adapted from the Mollasadra BPMS rules.
 * Deal stages stay compatible with the original scoring tests; milan-visa maps its 10 kanban stages onto them.
 */

export type DealStage = "qualification" | "proposal_sent" | "negotiation" | "won" | "lost";

export type CrmActivityChannel =
  | "whatsapp"
  | "telegram"
  | "email"
  | "phone"
  | "meeting"
  | "proposal"
  | "system"
  | "sms";

export type CrmActivityDirection = "outbound" | "inbound" | "internal";

export type ChurnRiskLevel = "low" | "medium" | "high";

export type AgentActionType =
  | "send_whatsapp"
  | "send_sms"
  | "send_email"
  | "create_followup"
  | "advance_deal"
  | "escalate_manager";

export type AgentActionStatus = "pending_approval" | "approved_executed" | "rejected";

export interface DealRecord {
  id: string;
  customer_id: number;
  title: string;
  process_key: string;
  process_name: string;
  stage: DealStage;
  value_m_toman: number;
  probability: number;
  owner_username: string;
  proposal_sent_at: string | null;
  expected_close_jalali: string;
  next_followup_at: string | null;
  stall_reason: string | null;
  loss_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface CrmActivityRecord {
  id: string;
  customer_id: number;
  deal_id: string | null;
  channel: CrmActivityChannel;
  direction: CrmActivityDirection;
  subject: string;
  body: string;
  author_username: string;
  author_name: string;
  ai_generated?: boolean;
  created_at: string;
}

export interface MinimalCustomerInput {
  id: number;
  full_name: string;
  company_name: string | null;
  mobile: string | null;
  email: string | null;
  lifecycle_stage: "lead" | "applicant" | "customer";
  source: string | null;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
}

export interface MinimalRequestInput {
  id: number;
  customer_id: number;
  process_key: string;
  process_name: string;
  business_key: string;
  status: string;
}

export interface EnrichedCustomerMetrics {
  customer_id: number;
  lead_score: number;
  score_reasons: string[];
  churn_risk: ChurnRiskLevel;
  risk_reason: string;
  days_since_last_contact: number | null;
  open_deals_count: number;
  open_pipeline_m_toman: number;
  won_value_m_toman: number;
  overdue_followup: boolean;
  last_activity_at: string | null;
  last_activity_summary: string | null;
}

export interface StalledProposalItem {
  deal_id: string;
  deal_title: string;
  customer_id: number;
  customer_name: string;
  company_name: string | null;
  mobile: string | null;
  owner_username: string;
  process_key: string;
  process_name: string;
  stage: DealStage;
  value_m_toman: number;
  proposal_sent_at: string;
  days_since_proposal: number;
  days_since_last_contact: number;
  risk_level: ChurnRiskLevel;
  stall_reason: string;
  recent_interactions: { channel: CrmActivityChannel; subject: string; body: string; created_at: string }[];
}

export interface PipelineStageSummary {
  stage: DealStage;
  label_fa: string;
  count: number;
  total_value_m_toman: number;
  weighted_value_m_toman: number;
}

export interface CrmIntelligenceOverview {
  total_open_deals: number;
  total_pipeline_m_toman: number;
  weighted_pipeline_m_toman: number;
  won_revenue_m_toman: number;
  stalled_proposals_count: number;
  stalled_proposals_value_m_toman: number;
  overdue_followups_count: number;
  pending_agent_actions: number;
  avg_lead_score: number;
  stages: PipelineStageSummary[];
  stalled_proposals: StalledProposalItem[];
  customer_metrics: Record<number, EnrichedCustomerMetrics>;
}

export const DEAL_STAGE_ORDER: DealStage[] = ["qualification", "proposal_sent", "negotiation", "won", "lost"];

export const DEAL_STAGE_FA: Record<DealStage, string> = {
  qualification: "نیازسنجی و ارزیابی",
  proposal_sent: "ارسال پیشنهاد تجاری",
  negotiation: "مذاکره و رفع ابهام",
  won: "قراردادشده (موفق)",
  lost: "از دست رفته",
};

export const DEAL_STAGE_PROBABILITY: Record<DealStage, number> = {
  qualification: 25,
  proposal_sent: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export const ACTIVITY_CHANNEL_FA: Record<CrmActivityChannel, string> = {
  whatsapp: "واتساپ",
  telegram: "تلگرام",
  email: "ایمیل",
  phone: "تماس تلفنی",
  meeting: "جلسه مشاوره",
  proposal: "ارسال پیشنهاد",
  system: "ثبت سیستمی",
  sms: "پیامک",
};

export const ACTION_TYPE_FA: Record<AgentActionType, string> = {
  send_whatsapp: "ارسال پیام واتساپ",
  send_sms: "ارسال پیامک",
  send_email: "ارسال ایمیل پیگیری",
  create_followup: "ثبت وظیفه پیگیری",
  advance_deal: "ارتقای مرحله فرصت",
  escalate_manager: "ارجاع به مدیر فروش",
};

export const ACTION_STATUS_FA: Record<AgentActionStatus, string> = {
  pending_approval: "در انتظار تأیید انسانی",
  approved_executed: "تأیید و اجرا شد",
  rejected: "رد شده",
};

export const RISK_LEVEL_FA: Record<ChurnRiskLevel, string> = {
  low: "ریسک پایین",
  medium: "نیاز به پیگیری",
  high: "ریسک بالای ریزش",
};

export function daysBetweenIso(olderIso: string | null | undefined, newerIso: string): number {
  if (!olderIso) return 0;
  const a = Date.parse(olderIso);
  const b = Date.parse(newerIso);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.floor((b - a) / 86_400_000));
}

export function nextDealStage(stage: DealStage): DealStage | null {
  if (stage === "qualification") return "proposal_sent";
  if (stage === "proposal_sent") return "negotiation";
  if (stage === "negotiation") return "won";
  return null;
}

export function computeLeadScore(
  customer: MinimalCustomerInput,
  deals: DealRecord[],
  activities: CrmActivityRecord[],
  requests: MinimalRequestInput[],
  nowIso: string,
): { score: number; reasons: string[] } {
  let score = 20;
  const reasons: string[] = [];

  if (customer.lifecycle_stage === "customer") {
    score += 24;
    reasons.push("مشتری قراردادی فعال");
  } else if (customer.lifecycle_stage === "applicant") {
    score += 15;
    reasons.push("متقاضی دارای پرونده رسمی");
  } else {
    score += 5;
  }

  if (customer.company_name && customer.mobile) {
    score += 10;
    reasons.push("پروفایل حقوقی و تماس تکمیل");
  } else if (customer.mobile || customer.email) {
    score += 5;
  }

  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const openValue = openDeals.reduce((sum, d) => sum + d.value_m_toman, 0);
  if (openValue >= 200) {
    score += 22;
    reasons.push(`ارزش فرصت‌های باز ${openValue.toLocaleString("en-US")} یورو`);
  } else if (openValue >= 60) {
    score += 15;
    reasons.push(`ارزش فرصت‌های باز ${openValue.toLocaleString("en-US")} یورو`);
  } else if (openValue > 0) {
    score += 9;
  }

  if (openDeals.some((d) => d.stage === "negotiation")) {
    score += 10;
    reasons.push("در مرحله مذاکره نهایی");
  } else if (openDeals.some((d) => d.stage === "proposal_sent")) {
    score += 6;
    reasons.push("پیشنهاد تجاری ارسال شده");
  }

  if (requests.length > 0) {
    score += Math.min(10, requests.length * 5);
  }

  if (activities.length > 0) {
    const sorted = [...activities].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const daysAgo = daysBetweenIso(sorted[0].created_at, nowIso);
    if (daysAgo <= 7) {
      score += 10;
      reasons.push("تعامل فعال در هفته اخیر");
    } else if (daysAgo <= 21) {
      score += 4;
    } else if (daysAgo > 30 && openDeals.length > 0) {
      score -= 10;
      reasons.push(`وقفه ${daysAgo} روزه در ارتباط`);
    }
  } else if (openDeals.length > 0) {
    score -= 6;
    reasons.push("بدون ثبت تعامل اخیر");
  }

  const clamped = Math.max(5, Math.min(99, Math.round(score)));
  return { score: clamped, reasons: reasons.slice(0, 3) };
}

export function computeChurnRisk(
  deals: DealRecord[],
  activities: CrmActivityRecord[],
  nowIso: string,
): {
  risk_level: ChurnRiskLevel;
  days_since_last_contact: number | null;
  risk_reason: string;
  overdue_followup: boolean;
} {
  const sortedActs = [...activities].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const lastAct = sortedActs[0] ?? null;
  const daysSinceContact = lastAct ? daysBetweenIso(lastAct.created_at, nowIso) : null;

  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const overdueFollowup = openDeals.some(
    (d) => d.next_followup_at !== null && Date.parse(d.next_followup_at) < Date.parse(nowIso),
  );

  if (openDeals.length === 0) {
    return {
      risk_level: "low",
      days_since_last_contact: daysSinceContact,
      risk_reason: deals.some((d) => d.stage === "won") ? "قرارداد منعقد شده و پایدار" : "بدون فرصت فروش معطل",
      overdue_followup: false,
    };
  }

  const stalledProposal = openDeals.find(
    (d) =>
      (d.stage === "proposal_sent" || d.stage === "negotiation") &&
      d.proposal_sent_at !== null &&
      daysBetweenIso(d.proposal_sent_at, nowIso) >= 14,
  );

  if (stalledProposal) {
    const proposalDays = daysBetweenIso(stalledProposal.proposal_sent_at, nowIso);
    const contactGap = daysSinceContact ?? proposalDays;
    if (contactGap >= 14 || proposalDays >= 30 || overdueFollowup) {
      return {
        risk_level: "high",
        days_since_last_contact: daysSinceContact,
        risk_reason:
          stalledProposal.stall_reason ||
          `پیشنهاد ${proposalDays} روز پیش ارسال شده و هنوز به قرارداد منجر نشده است`,
        overdue_followup: overdueFollowup,
      };
    }
    return {
      risk_level: "medium",
      days_since_last_contact: daysSinceContact,
      risk_reason: stalledProposal.stall_reason || `پیشنهاد در انتظار تصمیم مشتری (${proposalDays} روز)`,
      overdue_followup: overdueFollowup,
    };
  }

  if (overdueFollowup || (daysSinceContact !== null && daysSinceContact >= 12)) {
    return {
      risk_level: "medium",
      days_since_last_contact: daysSinceContact,
      risk_reason: overdueFollowup ? "موعد پیگیری برنامه‌ریزی‌شده گذشته است" : `${daysSinceContact} روز از آخرین تماس گذشته است`,
      overdue_followup: overdueFollowup,
    };
  }

  return {
    risk_level: "low",
    days_since_last_contact: daysSinceContact,
    risk_reason: "روند پیگیری در وضعیت عادی",
    overdue_followup: false,
  };
}

export function queryStalledProposals(
  customers: MinimalCustomerInput[],
  deals: DealRecord[],
  activities: CrmActivityRecord[],
  windowDays = 90,
  nowIso = new Date().toISOString(),
): StalledProposalItem[] {
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const actsByCustomer = new Map<number, CrmActivityRecord[]>();
  for (const a of activities) {
    const list = actsByCustomer.get(a.customer_id) ?? [];
    list.push(a);
    actsByCustomer.set(a.customer_id, list);
  }

  const results: StalledProposalItem[] = [];

  for (const deal of deals) {
    if (deal.stage !== "proposal_sent" && deal.stage !== "negotiation") continue;
    if (!deal.proposal_sent_at) continue;
    const daysSinceProposal = daysBetweenIso(deal.proposal_sent_at, nowIso);
    if (daysSinceProposal > windowDays) continue;

    const cust = customerMap.get(deal.customer_id);
    if (!cust) continue;

    const custActs = [...(actsByCustomer.get(deal.customer_id) ?? [])].sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
    );
    const lastContactDays = custActs[0] ? daysBetweenIso(custActs[0].created_at, nowIso) : daysSinceProposal;
    const riskLevel: ChurnRiskLevel =
      daysSinceProposal >= 30 || lastContactDays >= 14 ? "high" : daysSinceProposal >= 12 ? "medium" : "low";

    results.push({
      deal_id: deal.id,
      deal_title: deal.title,
      customer_id: cust.id,
      customer_name: cust.full_name,
      company_name: cust.company_name,
      mobile: cust.mobile,
      owner_username: deal.owner_username,
      process_key: deal.process_key,
      process_name: deal.process_name,
      stage: deal.stage,
      value_m_toman: deal.value_m_toman,
      proposal_sent_at: deal.proposal_sent_at,
      days_since_proposal: daysSinceProposal,
      days_since_last_contact: lastContactDays,
      risk_level: riskLevel,
      stall_reason: deal.stall_reason || "در انتظار تأیید نهایی شرایط مالی و زمان‌بندی اجرا",
      recent_interactions: custActs.slice(0, 4).map((a) => ({
        channel: a.channel,
        subject: a.subject,
        body: a.body,
        created_at: a.created_at,
      })),
    });
  }

  const riskWeight: Record<ChurnRiskLevel, number> = { high: 3, medium: 2, low: 1 };
  return results.sort(
    (a, b) =>
      riskWeight[b.risk_level] - riskWeight[a.risk_level] ||
      b.value_m_toman - a.value_m_toman ||
      b.days_since_proposal - a.days_since_proposal,
  );
}

export function buildCrmIntelligenceOverview(
  customers: MinimalCustomerInput[],
  deals: DealRecord[],
  activities: CrmActivityRecord[],
  requests: MinimalRequestInput[],
  pendingAgentActions: number,
  nowIso = new Date().toISOString(),
): CrmIntelligenceOverview {
  const dealsByCust = new Map<number, DealRecord[]>();
  const actsByCust = new Map<number, CrmActivityRecord[]>();
  const reqsByCust = new Map<number, MinimalRequestInput[]>();

  for (const d of deals) {
    const arr = dealsByCust.get(d.customer_id) ?? [];
    arr.push(d);
    dealsByCust.set(d.customer_id, arr);
  }
  for (const a of activities) {
    const arr = actsByCust.get(a.customer_id) ?? [];
    arr.push(a);
    actsByCust.set(a.customer_id, arr);
  }
  for (const r of requests) {
    const arr = reqsByCust.get(r.customer_id) ?? [];
    arr.push(r);
    reqsByCust.set(r.customer_id, arr);
  }

  const customerMetrics: Record<number, EnrichedCustomerMetrics> = {};
  let scoreSum = 0;
  let overdueCount = 0;

  for (const c of customers) {
    const cDeals = dealsByCust.get(c.id) ?? [];
    const cActs = [...(actsByCust.get(c.id) ?? [])].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const cReqs = reqsByCust.get(c.id) ?? [];
    const scored = computeLeadScore(c, cDeals, cActs, cReqs, nowIso);
    const risk = computeChurnRisk(cDeals, cActs, nowIso);
    const openDeals = cDeals.filter((d) => d.stage !== "won" && d.stage !== "lost");
    const wonValue = cDeals.filter((d) => d.stage === "won").reduce((s, d) => s + d.value_m_toman, 0);
    const openValue = openDeals.reduce((s, d) => s + d.value_m_toman, 0);
    scoreSum += scored.score;
    if (risk.overdue_followup) overdueCount += 1;
    customerMetrics[c.id] = {
      customer_id: c.id,
      lead_score: scored.score,
      score_reasons: scored.reasons,
      churn_risk: risk.risk_level,
      risk_reason: risk.risk_reason,
      days_since_last_contact: risk.days_since_last_contact,
      open_deals_count: openDeals.length,
      open_pipeline_m_toman: openValue,
      won_value_m_toman: wonValue,
      overdue_followup: risk.overdue_followup,
      last_activity_at: cActs[0]?.created_at ?? null,
      last_activity_summary: cActs[0] ? `${ACTIVITY_CHANNEL_FA[cActs[0].channel]}: ${cActs[0].subject}` : null,
    };
  }

  const stages: PipelineStageSummary[] = DEAL_STAGE_ORDER.map((stage) => {
    const inStage = deals.filter((d) => d.stage === stage);
    const total = inStage.reduce((s, d) => s + d.value_m_toman, 0);
    const weighted = Math.round(inStage.reduce((s, d) => s + (d.value_m_toman * d.probability) / 100, 0));
    return { stage, label_fa: DEAL_STAGE_FA[stage], count: inStage.length, total_value_m_toman: total, weighted_value_m_toman: weighted };
  });

  const openDealsAll = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const stalledProposals = queryStalledProposals(customers, deals, activities, 90, nowIso);

  return {
    total_open_deals: openDealsAll.length,
    total_pipeline_m_toman: openDealsAll.reduce((s, d) => s + d.value_m_toman, 0),
    weighted_pipeline_m_toman: Math.round(openDealsAll.reduce((s, d) => s + (d.value_m_toman * d.probability) / 100, 0)),
    won_revenue_m_toman: deals.filter((d) => d.stage === "won").reduce((s, d) => s + d.value_m_toman, 0),
    stalled_proposals_count: stalledProposals.length,
    stalled_proposals_value_m_toman: stalledProposals.reduce((s, x) => s + x.value_m_toman, 0),
    overdue_followups_count: overdueCount,
    pending_agent_actions: pendingAgentActions,
    avg_lead_score: customers.length ? Math.round(scoreSum / customers.length) : 0,
    stages,
    stalled_proposals: stalledProposals,
    customer_metrics: customerMetrics,
  };
}

export function buildAgentSystemContext(params: {
  actorName: string;
  actorRoles: string[];
  todayJalali: string;
  overview: CrmIntelligenceOverview;
  customers: MinimalCustomerInput[];
  deals: DealRecord[];
  activities: CrmActivityRecord[];
  activeTasksCount: number;
  activeInstancesCount: number;
  slaCompliancePct: number;
  topBottlenecks: { process_name: string; sla_pct: number; rework_pct: number; active: number }[];
}): string {
  const customerIndex = params.customers.map((c) => {
    const m = params.overview.customer_metrics[c.id];
    const cDeals = params.deals
      .filter((d) => d.customer_id === c.id)
      .map((d) => ({
        deal_id: d.id,
        title: d.title,
        process_name: d.process_name,
        stage: d.stage,
        stage_fa: DEAL_STAGE_FA[d.stage],
        value_m_toman: d.value_m_toman,
        proposal_sent_at: d.proposal_sent_at,
        stall_reason: d.stall_reason,
        owner: d.owner_username,
      }));
    const recentActs = params.activities
      .filter((a) => a.customer_id === c.id)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 3)
      .map((a) => ({
        channel: ACTIVITY_CHANNEL_FA[a.channel],
        subject: a.subject,
        body: a.body,
        date: a.created_at.slice(0, 10),
      }));
    return {
      customer_id: c.id,
      full_name: c.full_name,
      company_name: c.company_name ?? "شخص حقیقی",
      mobile: c.mobile,
      lifecycle_stage: c.lifecycle_stage,
      lead_score: m?.lead_score ?? 0,
      churn_risk: m?.churn_risk ?? "low",
      risk_reason: m?.risk_reason ?? "",
      deals: cDeals,
      recent_interactions: recentActs,
    };
  });

  return JSON.stringify(
    {
      organization: "میلان ویزا",
      actor: { name: params.actorName, roles: params.actorRoles },
      today_jalali: params.todayJalali,
      kpis: {
        total_open_deals: params.overview.total_open_deals,
        total_pipeline_m_toman: params.overview.total_pipeline_m_toman,
        won_revenue_m_toman: params.overview.won_revenue_m_toman,
        stalled_proposals_90d_count: params.overview.stalled_proposals_count,
        stalled_proposals_90d_value_m_toman: params.overview.stalled_proposals_value_m_toman,
        overdue_followups_count: params.overview.overdue_followups_count,
        active_bpmn_instances: params.activeInstancesCount,
        pending_bpmn_tasks: params.activeTasksCount,
        sla_compliance_pct: params.slaCompliancePct,
      },
      stalled_proposals_last_90_days: params.overview.stalled_proposals,
      process_bottlenecks: params.topBottlenecks,
      customers_and_deals: customerIndex,
    },
    null,
    2,
  );
}

export function nextLifecycleStage(current: "lead" | "applicant" | "customer", target?: "applicant" | "customer") {
  const order = ["lead", "applicant", "customer"] as const;
  const next = target ?? (current === "lead" ? "applicant" : "customer");
  if (order.indexOf(next) < order.indexOf(current)) return null;
  return next;
}

export function publicTrackView(input: { trackingCode: string; fullName: string; stageLabel: string; statusLabel: string }) {
  const first = input.fullName.trim().split(/\s+/)[0] || "متقاضی";
  return {
    tracking_code: input.trackingCode,
    first_name: first,
    stage: input.stageLabel,
    status: input.statusLabel,
  };
}
