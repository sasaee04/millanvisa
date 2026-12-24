"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { toFaDigits } from "@/lib/format";

type Step = { id: string; label: string; hint: string; href: string; count: number; sla: number };

export default function ProcessesPage() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ steps: Step[] }>("/api/processes").then((data) => setSteps(data.steps)).catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>فرایندها</h1>
          <p className="muted">نقشه فرایند سرنخ تا مشتری میلان ویزا. هر مرحله تعداد زنده و موارد گذشته از SLA را نشان می‌دهد و با کلیک باز می‌شود.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card">
        <h3>فرایند سرنخ تا مشتری</h3>
        <p className="muted">سرنخ ← امتیازدهی ← مشاوره ← ارزیابی ← پیشنهاد و قرارداد ← مدارک ← تشکیل پرونده ← سفارت ← نتیجه ← پس از فروش</p>
        <div className="process-map">
          {steps.map((step, index) => (
            <Link key={step.id} href={step.href} className="card process-step">
              <div className="muted">مرحله {toFaDigits(index + 1)}</div>
              <strong>{step.label}</strong>
              <div className="muted">{step.hint}</div>
              <div className="process-count">{toFaDigits(step.count)}</div>
              <div className="muted">SLA گذشته: {toFaDigits(step.sla)}</div>
            </Link>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>ابزارهای فرایند</h3>
        <div className="action-bar">
          <Link className="btn secondary" href="/automation">اتوماسیون / قوانین</Link>
          <Link className="btn secondary" href="/booking">رزرو مشاوره</Link>
          <Link className="btn secondary" href="/portals">پرتال</Link>
        </div>
      </div>
    </div>
  );
}
