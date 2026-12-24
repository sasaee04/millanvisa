import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCrmIntelligenceOverview,
  computeChurnRisk,
  computeLeadScore,
  nextLifecycleStage,
  publicTrackView,
  queryStalledProposals,
  type CrmActivityRecord,
  type DealRecord,
  type MinimalCustomerInput,
} from "./crm_intelligence";
import { dealStageForLead, leadProbability } from "./crm_adapt";

const NOW = "2026-12-14T12:00:00.000Z";
const daysAgo = (d: number) => new Date(Date.parse(NOW) - d * 86_400_000).toISOString();

test("computeLeadScore & computeChurnRisk prioritize high-value stalled proposals", () => {
  const cust: MinimalCustomerInput = {
    id: 10,
    full_name: "بهرام شریفی",
    company_name: "پارس‌نیک",
    mobile: "09123458890",
    email: "b@parsnik.ir",
    lifecycle_stage: "applicant",
    source: "referral",
    assigned_to: "sales.lead",
    notes: null,
    created_at: daysAgo(50),
  };

  const deals: DealRecord[] = [
    {
      id: "DL-99",
      customer_id: 10,
      title: "ثبت شرکت SL اسپانیا",
      process_key: "EuropeCompanyRegistrationProcess",
      process_name: "ثبت شرکت در اروپا",
      stage: "proposal_sent",
      value_m_toman: 420,
      probability: 50,
      owner_username: "sales.lead",
      proposal_sent_at: daysAgo(38),
      expected_close_jalali: "1405/10/15",
      next_followup_at: daysAgo(5),
      stall_reason: "مقایسه مالیاتی و پرداخت قسطی",
      loss_reason: null,
      created_at: daysAgo(45),
      updated_at: daysAgo(19),
    },
  ];

  const acts: CrmActivityRecord[] = [
    {
      id: "ACT-1",
      customer_id: 10,
      deal_id: "DL-99",
      channel: "whatsapp",
      direction: "inbound",
      subject: "سؤال درباره اقساط",
      body: "امکان پرداخت در ۳ قسط وجود دارد؟",
      author_username: "sales.lead",
      author_name: "پریسا نعمتی",
      created_at: daysAgo(19),
    },
  ];

  const scored = computeLeadScore(cust, deals, acts, [], NOW);
  assert.ok(scored.score >= 55 && scored.score <= 99, `expected strong score, got ${scored.score}`);

  const risk = computeChurnRisk(deals, acts, NOW);
  assert.equal(risk.risk_level, "high");
  assert.equal(risk.overdue_followup, true);
  assert.equal(risk.days_since_last_contact, 19);

  const stalled = queryStalledProposals([cust], deals, acts, 90, NOW);
  assert.equal(stalled.length, 1);
  assert.equal(stalled[0].customer_name, "بهرام شریفی");
  assert.equal(stalled[0].days_since_proposal, 38);
  assert.equal(stalled[0].recent_interactions.length, 1);
});

test("queryStalledProposals excludes won deals and proposals older than 90-day window", () => {
  const customers: MinimalCustomerInput[] = [
    {
      id: 1,
      full_name: "مشتری اول",
      company_name: "شرکت الف",
      mobile: "09120000001",
      email: null,
      lifecycle_stage: "customer",
      source: "portal",
      assigned_to: "sales.lead",
      notes: null,
      created_at: daysAgo(120),
    },
  ];
  const deals: DealRecord[] = [
    {
      id: "DL-1",
      customer_id: 1,
      title: "معامله موفق",
      process_key: "IranCompanyRegistrationProcess",
      process_name: "ثبت شرکت",
      stage: "won",
      value_m_toman: 200,
      probability: 100,
      owner_username: "sales.lead",
      proposal_sent_at: daysAgo(20),
      expected_close_jalali: "1405/09/10",
      next_followup_at: null,
      stall_reason: null,
      loss_reason: null,
      created_at: daysAgo(30),
      updated_at: daysAgo(5),
    },
    {
      id: "DL-2",
      customer_id: 1,
      title: "پیشنهاد خیلی قدیمی",
      process_key: "IranCompanyRegistrationProcess",
      process_name: "ثبت شرکت",
      stage: "proposal_sent",
      value_m_toman: 150,
      probability: 50,
      owner_username: "sales.lead",
      proposal_sent_at: daysAgo(110),
      expected_close_jalali: "1405/07/01",
      next_followup_at: null,
      stall_reason: null,
      loss_reason: null,
      created_at: daysAgo(115),
      updated_at: daysAgo(100),
    },
  ];

  const stalled = queryStalledProposals(customers, deals, [], 90, NOW);
  assert.equal(stalled.length, 0);

  const overview = buildCrmIntelligenceOverview(customers, deals, [], [], 0, NOW);
  assert.equal(overview.won_revenue_m_toman, 200);
  assert.equal(overview.stalled_proposals_count, 0);
});

test("milan-visa stages map onto deal probability, convert flow, and public tracking", () => {
  assert.equal(dealStageForLead("proposal"), "proposal_sent");
  assert.equal(dealStageForLead("contract"), "negotiation");
  assert.equal(dealStageForLead("approved"), "won");
  assert.equal(leadProbability({ stage: "proposal", win_probability: null }), 50);
  assert.equal(nextLifecycleStage("lead"), "applicant");
  assert.equal(nextLifecycleStage("applicant"), "customer");
  assert.equal(nextLifecycleStage("customer", "applicant"), null);

  const tracked = publicTrackView({
    trackingCode: "REQ-1405-0001",
    fullName: "نازنین حسینی",
    stageLabel: "پیشنهاد",
    statusLabel: "در حال گردش",
  });
  assert.equal(tracked.first_name, "نازنین");
  assert.equal(tracked.stage, "پیشنهاد");
  assert.equal("full_name" in tracked, false);
  assert.equal(JSON.stringify(tracked).includes("0912"), false);

  const overview = buildCrmIntelligenceOverview(
    [{
      id: 5,
      full_name: "نازنین حسینی",
      company_name: null,
      mobile: "09121110005",
      email: null,
      lifecycle_stage: "applicant",
      source: "email",
      assigned_to: "کارشناس ۱",
      notes: null,
      created_at: daysAgo(20),
    }],
    [{
      id: "lead-5",
      customer_id: 5,
      title: "تمکن فرانسه",
      process_key: "MilanVisa_financial_france",
      process_name: "تمکن مالی",
      stage: "proposal_sent",
      value_m_toman: 20000,
      probability: 50,
      owner_username: "کارشناس ۱",
      proposal_sent_at: daysAgo(16),
      expected_close_jalali: "",
      next_followup_at: daysAgo(2),
      stall_reason: "بی‌پاسخ",
      loss_reason: null,
      created_at: daysAgo(20),
      updated_at: daysAgo(8),
    }],
    [],
    [],
    2,
    NOW,
  );
  assert.equal(overview.pending_agent_actions, 2);
  assert.ok(overview.stalled_proposals_count >= 1);
  const ctx = JSON.parse(
    JSON.stringify({
      stalled_proposals_last_90_days: overview.stalled_proposals,
      kpis: { stalled_proposals_90d_count: overview.stalled_proposals_count },
    }),
  ) as { stalled_proposals_last_90_days: unknown[]; kpis: { stalled_proposals_90d_count: number } };
  assert.equal(ctx.kpis.stalled_proposals_90d_count, ctx.stalled_proposals_last_90_days.length);
});
