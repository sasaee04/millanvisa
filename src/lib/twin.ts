import { sql, sqlOne } from "./db";
import { DOC_KINDS, STAGES, labelOf } from "./catalog";
import { generateGemini } from "./gemini";
import { maskSensitive } from "./mask";
import { getCaseByLead, getLead, listChecklist, listDocuments } from "./queries";
import { openCaseForLead } from "./case_open";

export const JOURNEY_STEPS = [
  { id: "assessment", label: "ارزیابی" },
  { id: "apply", label: "ثبت درخواست" },
  { id: "documents", label: "مدارک" },
  { id: "payment", label: "پرداخت" },
  { id: "embassy", label: "نوبت سفارت" },
  { id: "result", label: "نتیجه" },
] as const;

const REQUIRED_KINDS = DOC_KINDS.filter((item) => item.id !== "other").map((item) => item.id);

export type TwinFactor = {
  id: string;
  label: string;
  score: number;
  weight: number;
  detail: string;
};

export type TwinModel = {
  lead: { id: string; full_name: string; stage: string; stage_label: string; service: string | null; country: string | null } | null;
  case: { id: string; code: string; title: string; stage: string; stage_label: string; embassy_at: string | null; due_at: string | null } | null;
  request: { tracking_code: string; process_name: string; status: string } | null;
  assessmentDone: boolean;
  documents: { uploaded: number; required: number; kinds: string[] };
  checklist: { done: number; total: number };
  payments: { due_eur: number; paid_eur: number; open: number };
  appointment: { starts_at: string; status: string } | null;
  radar: { label: string; at: string; kind: string }[];
  factors: TwinFactor[];
  score: number;
  journey: { id: string; label: string; done: boolean; current: boolean }[];
  next: { label: string; href: string; reason: string };
  process: { id: string; label: string; done: boolean; current: boolean }[];
  ai: { advice: string | null; risks: string | null; labelled: true; missing: string | null };
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function stageIndex(stage: string) {
  const index = STAGES.findIndex((item) => item.id === stage);
  return index < 0 ? 0 : index;
}

export async function buildTwin(leadId: string, options?: { applicant?: boolean; withAi?: boolean }): Promise<TwinModel> {
  const lead = await getLead(leadId);
  const request = await sqlOne<{ tracking_code: string; process_name: string; status: string; form_data: { passport_expiry?: string } | string | null }>(
    "select tracking_code, process_name, status, form_data from service_requests where lead_id = $1 order by created_at desc limit 1",
    [leadId],
  );
  if (request && !(await getCaseByLead(leadId))) await openCaseForLead(leadId, "پذیرش متقاضی");
  const item = await getCaseByLead(leadId);
  const documents = item ? await listDocuments(item.id) : [];
  const checklist = item ? await listChecklist(item.id) : [];
  const invoices = await sql<{ total_eur: number; paid_eur: number; due_at: string | null; status: string; title: string }>(
    "select total_eur, paid_eur, due_at, status, title from invoices where lead_id = $1",
    [leadId],
  );
  const appointment = await sqlOne<{ starts_at: string; status: string }>(
    `select starts_at, status from appointments
     where lead_id = $1 and status <> 'cancelled'
     order by starts_at desc limit 1`,
    [leadId],
  );
  const uploadedKinds = new Set(documents.map((doc) => doc.kind));
  const uploadedRequired = REQUIRED_KINDS.filter((kind) => uploadedKinds.has(kind)).length;
  const checklistDone = checklist.filter((row) => row.status === "received" || row.status === "reviewed").length;
  const paid = invoices.reduce((sum, row) => sum + Number(row.paid_eur || 0), 0);
  const total = invoices.reduce((sum, row) => sum + Number(row.total_eur || 0), 0);
  const due = Math.max(0, total - paid);
  const openInvoices = invoices.filter((row) => Number(row.total_eur) > Number(row.paid_eur)).length;

  const form = typeof request?.form_data === "string" ? JSON.parse(request.form_data) as { passport_expiry?: string } : request?.form_data;
  const radar: TwinModel["radar"] = [];
  if (form?.passport_expiry) radar.push({ label: "انقضای پاسپورت", at: form.passport_expiry, kind: "passport" });
  if (item?.embassy_at) radar.push({ label: "وقت سفارت", at: item.embassy_at, kind: "embassy" });
  if (item?.due_at) radar.push({ label: "موعد پرونده", at: item.due_at, kind: "case" });
  for (const invoice of invoices) {
    if (invoice.due_at && Number(invoice.total_eur) > Number(invoice.paid_eur)) {
      radar.push({ label: `سررسید ${invoice.title}`, at: invoice.due_at, kind: "payment" });
    }
  }
  if (appointment?.starts_at) radar.push({ label: "نوبت مشاوره", at: appointment.starts_at, kind: "appointment" });

  const stage = item?.stage || lead?.stage || "new";
  const stageScore = clamp((stageIndex(stage) / Math.max(STAGES.length - 2, 1)) * 100);
  const docScore = REQUIRED_KINDS.length ? clamp((uploadedRequired / REQUIRED_KINDS.length) * 100) : 0;
  const checkScore = checklist.length ? clamp((checklistDone / checklist.length) * 100) : documents.length ? 40 : 0;
  const payScore = invoices.length === 0 ? (request ? 20 : 0) : clamp((paid / Math.max(total, 1)) * 100);
  const appointScore = item?.embassy_at || appointment ? 100 : ["embassy", "approved"].includes(stage) ? 40 : 0;
  const soon = radar.filter((row) => {
    const at = Date.parse(row.at);
    return Number.isFinite(at) && at - Date.now() < 14 * 24 * 60 * 60 * 1000;
  }).length;
  const radarScore = radar.length === 0 ? 50 : clamp(100 - soon * 25);

  const factors: TwinFactor[] = [
    { id: "stage", label: "مرحله فرایند", score: stageScore, weight: 20, detail: `مرحله فعلی: ${labelOf(STAGES, stage)} از ۱۰ مرحله.` },
    { id: "documents", label: "مدارک لازم", score: docScore, weight: 25, detail: `${uploadedRequired} از ${REQUIRED_KINDS.length} نوع مدرک اصلی بارگذاری شده است.` },
    { id: "checklist", label: "چک‌لیست", score: checkScore, weight: 20, detail: checklist.length ? `${checklistDone} از ${checklist.length} مورد چک‌لیست دریافت یا بررسی شده است.` : "چک‌لیست هنوز برای این پرونده ساخته نشده است." },
    { id: "payments", label: "پرداخت", score: payScore, weight: 15, detail: invoices.length ? `پرداخت‌شده ${paid} یورو از ${total} یورو. مانده ${due} یورو.` : "فاکتوری برای این پرونده ثبت نشده است." },
    { id: "appointment", label: "نوبت", score: appointScore, weight: 10, detail: item?.embassy_at ? "وقت سفارت ثبت شده است." : appointment ? "نوبت مشاوره ثبت شده است." : "نوبت سفارت یا مشاوره هنوز ثبت نشده است." },
    { id: "radar", label: "سررسیدها", score: radarScore, weight: 10, detail: soon ? `${soon} تاریخ تا ۱۴ روز آینده نزدیک است.` : radar.length ? "تاریخ نزدیکی در رادار نیست." : "تاریخ انقضا یا سررسیدی ثبت نشده است." },
  ];
  const weightSum = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const score = clamp(factors.reduce((sum, factor) => sum + factor.score * factor.weight, 0) / weightSum);

  const applyDone = Boolean(request || item);
  const docsDone = uploadedRequired >= Math.min(3, REQUIRED_KINDS.length) || (checklist.length > 0 && checklistDone === checklist.length);
  const payDone = invoices.length > 0 && due === 0;
  const embassyDone = Boolean(item?.embassy_at) || ["embassy", "approved"].includes(stage);
  const resultDone = stage === "approved" || item?.outcome === "approved";
  const journeyFlags = [
    applyDone,
    applyDone,
    docsDone,
    payDone,
    embassyDone,
    resultDone,
  ];
  const currentJourney = journeyFlags.findIndex((done) => !done);
  const journey = JOURNEY_STEPS.map((step, index) => ({
    id: step.id,
    label: step.label,
    done: journeyFlags[index] ?? false,
    current: index === (currentJourney < 0 ? JOURNEY_STEPS.length - 1 : currentJourney),
  }));

  const applicant = options?.applicant !== false;
  const base = applicant ? "/me" : item ? `/cases/${item.id}` : lead ? `/leads/${lead.id}` : "/crm";
  let next = { label: "ثبت درخواست", href: applicant ? "/apply" : "/leads", reason: "هنوز درخواستی برای این حساب ثبت نشده است." };
  if (!applyDone) next = { label: "ثبت درخواست", href: "/apply", reason: "برای ساخت پرونده، درخواست خدمت را ثبت کنید." };
  else if (!docsDone) next = { label: "بارگذاری مدارک", href: applicant ? "/me/documents" : `${base}?tab=twin`, reason: "مدارک اصلی هنوز کامل نیست." };
  else if (invoices.length > 0 && due > 0) next = { label: "پرداخت مانده", href: applicant ? "/me/payments" : "/finance", reason: "فاکتور باز دارید." };
  else if (!embassyDone) next = { label: "پیگیری نوبت", href: applicant ? "/me/appointments" : "/booking", reason: "نوبت سفارت یا مشاوره هنوز قطعی نشده است." };
  else if (!resultDone) next = { label: "پیگیری نتیجه", href: applicant ? "/me/case" : base, reason: "پرونده در مرحله نتیجه است." };
  else next = { label: "مشاهده پرونده", href: applicant ? "/me/case" : base, reason: "مراحل اصلی این پرونده انجام شده است." };

  const process = STAGES.filter((row) => row.id !== "lost").map((row) => ({
    id: row.id,
    label: row.label,
    done: stageIndex(stage) > stageIndex(row.id),
    current: row.id === stage,
  }));

  let advice: string | null = null;
  let risks: string | null = null;
  let missing: string | null = null;
  if (options?.withAi) {
    const summary = maskSensitive(
      [
        `مرحله: ${labelOf(STAGES, stage)}`,
        `مدارک: ${uploadedRequired}/${REQUIRED_KINDS.length}`,
        `چک‌لیست: ${checklistDone}/${checklist.length}`,
        `مانده پرداخت: ${due}`,
        `نوبت سفارت: ${item?.embassy_at ?? "ثبت نشده"}`,
        `امتیاز آمادگی: ${score}`,
        next.reason,
      ].join("\n"),
    );
    const result = await generateGemini({
      system: "تو مشاور پرونده ویزا هستی. فقط بر اساس داده‌های داده‌شده یک اقدام بعدی کوتاه و حداکثر سه نکته ریسک بنویس. آمار سفارت، درصد شانس ویزا و عدد ساختگی نساز. پاسخ را به فارسی و بدون مقدمه بده.",
      user: summary,
    });
    if (result.ok) {
      advice = result.text.slice(0, 600);
      risks = result.text.slice(0, 600);
    } else {
      missing = result.error;
    }
  }

  return {
    lead: lead
      ? { id: lead.id, full_name: lead.full_name, stage: lead.stage, stage_label: labelOf(STAGES, lead.stage), service: lead.service, country: lead.country }
      : null,
    case: item
      ? { id: item.id, code: item.code, title: item.title, stage: item.stage, stage_label: labelOf(STAGES, item.stage), embassy_at: item.embassy_at, due_at: item.due_at }
      : null,
    request: request ? { tracking_code: request.tracking_code, process_name: request.process_name, status: request.status } : null,
    assessmentDone: applyDone,
    documents: { uploaded: documents.length, required: REQUIRED_KINDS.length, kinds: [...uploadedKinds] },
    checklist: { done: checklistDone, total: checklist.length },
    payments: { due_eur: due, paid_eur: paid, open: openInvoices },
    appointment: appointment,
    radar,
    factors,
    score,
    journey,
    next,
    process,
    ai: { advice, risks, labelled: true, missing },
  };
}
