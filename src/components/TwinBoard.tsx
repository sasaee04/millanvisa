"use client";

import Link from "next/link";
import { toFaDigits } from "@/lib/format";

export type TwinView = {
  score: number;
  factors: { id: string; label: string; score: number; weight: number; detail: string }[];
  journey: { id: string; label: string; done: boolean; current: boolean }[];
  process: { id: string; label: string; done: boolean; current: boolean }[];
  next: { label: string; href: string; reason: string };
  documents: { uploaded: number; required: number };
  checklist: { done: number; total: number };
  payments: { due_eur: number; paid_eur: number };
  appointment: { starts_at: string; status: string } | null;
  radar: { label: string; at: string }[];
  case: { code: string; title: string; stage_label: string } | null;
  request: { tracking_code: string; process_name: string } | null;
  lead: { full_name: string; stage_label: string } | null;
  ai: { advice: string | null; missing: string | null };
};

export function TwinBoard({ twin, aiBusy, onAskAi }: { twin: TwinView; aiBusy?: boolean; onAskAi?: () => void }) {
  return (
    <div className="grid" style={{ gap: 20 }}>
      <section className="twin-hero">
        <div>
          <span className="pill">دوقلوی دیجیتال پرونده</span>
          <h1>آمادگی پرونده: {toFaDigits(twin.score)} از ۱۰۰</h1>
          <p>این عدد از مرحله، مدارک، چک‌لیست، پرداخت، نوبت و سررسیدهای همین پرونده حساب می‌شود. شانس سفارت نیست.</p>
          <p className="muted">{twin.case ? `${twin.case.title} · ${twin.case.code}` : twin.request ? `${twin.request.process_name} · ${twin.request.tracking_code}` : "هنوز پرونده‌ای باز نشده است."}</p>
        </div>
        <div className="twin-score">
          <strong>{toFaDigits(twin.score)}</strong>
          <span>امتیاز آمادگی</span>
        </div>
      </section>

      <div className="journey-stepper" aria-label="مسیر پرونده">
        {twin.journey.map((step) => (
          <div key={step.id} className={`journey-step ${step.done ? "done" : ""} ${step.current ? "on" : ""}`}>
            {step.label}
          </div>
        ))}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>قدم بعدی</h2>
        <p>{twin.next.reason}</p>
        <Link className="btn twin-next" href={twin.next.href}>{twin.next.label}</Link>
      </div>

      <div className="grid charts">
        {twin.factors.map((factor) => (
          <div key={factor.id} className="card">
            <div className="muted">{factor.label} · وزن {toFaDigits(factor.weight)}</div>
            <strong style={{ fontSize: 28 }}>{toFaDigits(factor.score)}</strong>
            <p className="muted">{factor.detail}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>فرایند ۱۰ مرحله‌ای</h3>
        <div className="journey-stepper">
          {twin.process.map((step) => (
            <div key={step.id} className={`journey-step ${step.done ? "done" : ""} ${step.current ? "on" : ""}`}>{step.label}</div>
          ))}
        </div>
      </div>

      <div className="grid charts">
        <div className="card">
          <h3>مدارک و چک‌لیست</h3>
          <p>بارگذاری‌شده: {toFaDigits(twin.documents.uploaded)} · انواع لازم: {toFaDigits(twin.documents.required)}</p>
          <p>چک‌لیست: {toFaDigits(twin.checklist.done)} از {toFaDigits(twin.checklist.total)}</p>
        </div>
        <div className="card">
          <h3>پرداخت و نوبت</h3>
          <p>پرداخت‌شده {toFaDigits(twin.payments.paid_eur)} · مانده {toFaDigits(twin.payments.due_eur)}</p>
          <p>{twin.appointment ? `نوبت: ${twin.appointment.starts_at}` : "نوبت مشاوره‌ای ثبت نشده است."}</p>
        </div>
        <div className="card">
          <h3>رادار سررسید</h3>
          {twin.radar.length === 0 ? <p className="muted">تاریخ سررسیدی ثبت نشده است.</p> : null}
          {twin.radar.map((item) => (
            <div key={`${item.label}-${item.at}`}>{item.label}: {item.at}</div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>توصیه هوش مصنوعی</h3>
        <p className="muted">این متن توصیه هوش مصنوعی است و تصمیم کارشناس یا سفارت نیست.</p>
        {twin.ai.advice ? <p>{twin.ai.advice}</p> : <p className="muted">{twin.ai.missing || "برای دیدن اقدام بعدی پیشنهادی، تحلیل را اجرا کنید."}</p>}
        {onAskAi ? <button className="btn secondary" disabled={aiBusy} onClick={onAskAi}>{aiBusy ? "در حال تحلیل..." : "گرفتن توصیه هوش مصنوعی"}</button> : null}
      </div>
    </div>
  );
}
