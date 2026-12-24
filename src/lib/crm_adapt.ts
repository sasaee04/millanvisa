import {
  ACTIVITY_CHANNEL_FA,
  DEAL_STAGE_PROBABILITY,
  RISK_LEVEL_FA,
  buildCrmIntelligenceOverview,
  computeChurnRisk,
  computeLeadScore,
  daysBetweenIso,
  type CrmActivityChannel,
  type CrmActivityRecord,
  type DealRecord,
  type DealStage,
  type MinimalCustomerInput,
  type MinimalRequestInput,
} from "./crm_intelligence";
import { SERVICES, STAGES, labelOf } from "./catalog";
import type { Activity, Lead } from "./types";

export const STAGE_PROBABILITY: Record<string, number> = {
  new: 10,
  scored: 20,
  qualified: 30,
  consultation: 40,
  proposal: 50,
  contract: 75,
  documents: 85,
  embassy: 90,
  approved: 100,
  lost: 0,
};

export function dealStageForLead(stage: string): DealStage {
  if (stage === "lost") return "lost";
  if (stage === "proposal") return "proposal_sent";
  if (stage === "contract") return "negotiation";
  if (stage === "documents" || stage === "embassy" || stage === "approved") return "won";
  return "qualification";
}

export function leadProbability(lead: Pick<Lead, "stage" | "win_probability">) {
  if (typeof lead.win_probability === "number") return lead.win_probability;
  return STAGE_PROBABILITY[lead.stage] ?? DEAL_STAGE_PROBABILITY[dealStageForLead(lead.stage)];
}

export function numericCustomerId(leadId: string) {
  let hash = 0;
  for (const ch of leadId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash || 1;
}

function channelOf(value: string | null | undefined): CrmActivityChannel {
  if (value === "whatsapp" || value === "telegram" || value === "email" || value === "sms" || value === "phone" || value === "meeting" || value === "proposal") {
    return value;
  }
  if (value === "call") return "phone";
  return "system";
}

export function adaptLead(lead: Lead, index: number): MinimalCustomerInput {
  const lifecycle = lead.lifecycle_stage === "applicant" || lead.lifecycle_stage === "customer" ? lead.lifecycle_stage : lead.stage === "approved" || lead.stage === "contract" || lead.stage === "documents" || lead.stage === "embassy" ? "customer" : lead.stage === "qualified" || lead.stage === "consultation" || lead.stage === "proposal" ? "applicant" : "lead";
  return {
    id: index,
    full_name: lead.full_name,
    company_name: null,
    mobile: lead.phone,
    email: lead.email,
    lifecycle_stage: lifecycle,
    source: lead.source,
    assigned_to: lead.owner_name,
    notes: lead.notes,
    created_at: lead.created_at,
  };
}

export function adaptDeal(lead: Lead, customerId: number): DealRecord {
  const stage = dealStageForLead(lead.stage);
  const proposalAt = lead.proposal_sent_at ?? (stage === "proposal_sent" || stage === "negotiation" ? lead.stage_entered_at : null);
  return {
    id: lead.id,
    customer_id: customerId,
    title: `${lead.full_name} — ${labelOf(SERVICES, lead.service)}`,
    process_key: lead.service && lead.country ? `MilanVisa_${lead.service}_${lead.country}` : "MilanVisa_intake",
    process_name: labelOf(SERVICES, lead.service),
    stage,
    value_m_toman: lead.estimated_value_eur ?? 0,
    probability: leadProbability(lead),
    owner_username: lead.owner_name ?? "",
    proposal_sent_at: proposalAt,
    expected_close_jalali: "",
    next_followup_at: lead.next_followup_at ?? lead.due_at,
    stall_reason: lead.stall_reason ?? null,
    loss_reason: lead.lost_reason,
    created_at: lead.created_at,
    updated_at: lead.updated_at,
  };
}

export function adaptActivity(activity: Activity, customerId: number, dealId: string | null): CrmActivityRecord {
  return {
    id: activity.id,
    customer_id: customerId,
    deal_id: dealId,
    channel: channelOf(activity.channel ?? activity.kind),
    direction: activity.direction === "in" || activity.direction === "inbound" ? "inbound" : activity.direction === "out" || activity.direction === "outbound" ? "outbound" : "internal",
    subject: activity.summary,
    body: activity.summary,
    author_username: activity.actor ?? "",
    author_name: activity.actor ?? "سامانه",
    created_at: activity.created_at,
  };
}

export function nextBestAction(input: {
  stage: string;
  risk: string;
  daysSinceContact: number | null;
  overdue: boolean;
}) {
  if (input.stage === "lost" || input.stage === "approved") return "پیگیری پس از فروش یا بستن پرونده";
  if (input.risk === "high" || input.overdue) return "تماس فوری و ثبت پیگیری در صف تأیید";
  if (input.stage === "new") return "تماس اول و تکمیل اطلاعات";
  if (input.stage === "proposal" || input.stage === "contract") return "پیگیری تصمیم پیشنهاد یا قرارداد";
  if ((input.daysSinceContact ?? 0) >= 7) return "پیگیری ارتباط این هفته";
  return "ادامه مرحله جاری قیف";
}

export function intelligenceForLead(lead: Lead, activities: Activity[], requests: MinimalRequestInput[], nowIso = new Date().toISOString()) {
  const customer = adaptLead(lead, 1);
  const deal = adaptDeal(lead, 1);
  const acts = activities.map((item) => adaptActivity(item, 1, lead.id));
  const scored = computeLeadScore(customer, [deal], acts, requests, nowIso);
  const risk = computeChurnRisk([deal], acts, nowIso);
  return {
    lead_id: lead.id,
    score: scored.score,
    score_reasons: scored.reasons,
    win_probability: deal.probability,
    deal_stage: deal.stage,
    value_eur: deal.value_m_toman,
    weighted_eur: Math.round((deal.value_m_toman * deal.probability) / 100),
    churn_risk: risk.risk_level,
    churn_label: RISK_LEVEL_FA[risk.risk_level],
    risk_reason: risk.risk_reason,
    days_since_last_contact: risk.days_since_last_contact,
    overdue_followup: risk.overdue_followup,
    stalled: (deal.stage === "proposal_sent" || deal.stage === "negotiation") && Boolean(deal.proposal_sent_at) && daysBetweenIso(deal.proposal_sent_at, nowIso) >= 14,
    next_best_action: nextBestAction({
      stage: lead.stage,
      risk: risk.risk_level,
      daysSinceContact: risk.days_since_last_contact,
      overdue: risk.overdue_followup,
    }),
    timeline: acts
      .slice()
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 8)
      .map((item) => ({
        channel: ACTIVITY_CHANNEL_FA[item.channel],
        direction: item.direction === "inbound" ? "ورودی" : item.direction === "outbound" ? "خروجی" : "داخلی",
        summary: item.subject,
        created_at: item.created_at,
      })),
    stage_label: labelOf(STAGES, lead.stage),
  };
}

export function buildMilanOverview(leads: Lead[], activities: Activity[], requests: MinimalRequestInput[], pendingAgentActions: number, nowIso = new Date().toISOString()) {
  const customers = leads.map((lead, index) => adaptLead(lead, index + 1));
  const idByLead = new Map(leads.map((lead, index) => [lead.id, index + 1]));
  const deals = leads.map((lead, index) => adaptDeal(lead, index + 1));
  const acts = activities
    .filter((item) => item.lead_id && idByLead.has(item.lead_id))
    .map((item) => adaptActivity(item, idByLead.get(item.lead_id!)!, item.lead_id));
  const overview = buildCrmIntelligenceOverview(customers, deals, acts, requests, pendingAgentActions, nowIso);
  const leadByCustomer = new Map(leads.map((lead, index) => [index + 1, lead]));
  return {
    overview,
    stalled: overview.stalled_proposals.map((item) => ({
      ...item,
      lead_id: item.deal_id,
      value_eur: item.value_m_toman,
      is_sample: leadByCustomer.get(item.customer_id)?.is_sample ?? false,
    })),
    at_risk: customers
      .map((customer) => {
        const metrics = overview.customer_metrics[customer.id];
        const lead = leadByCustomer.get(customer.id);
        return {
          lead_id: lead?.id ?? "",
          name: customer.full_name,
          risk: metrics?.churn_risk ?? "low",
          risk_label: RISK_LEVEL_FA[metrics?.churn_risk ?? "low"],
          reason: metrics?.risk_reason ?? "",
          next_best_action: nextBestAction({
            stage: lead?.stage ?? "new",
            risk: metrics?.churn_risk ?? "low",
            daysSinceContact: metrics?.days_since_last_contact ?? null,
            overdue: metrics?.overdue_followup ?? false,
          }),
          is_sample: lead?.is_sample ?? false,
        };
      })
      .filter((item) => item.risk !== "low")
      .slice(0, 8),
  };
}

export function kanbanTotals(leads: Lead[]) {
  return STAGES.map((stage) => {
    const items = leads.filter((lead) => lead.stage === stage.id);
    const total = items.reduce((sum, lead) => sum + (lead.estimated_value_eur ?? 0), 0);
    const weighted = Math.round(items.reduce((sum, lead) => sum + ((lead.estimated_value_eur ?? 0) * leadProbability(lead)) / 100, 0));
    return { stage: stage.id, count: items.length, total_eur: total, weighted_eur: weighted };
  });
}
