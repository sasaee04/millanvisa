"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { toFaDigits } from "@/lib/format";
import { PublicShell } from "@/components/ui";

function Results() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [row, setRow] = useState<{ goal: string; country: string; language_level: string; funds_note: string; score: number; summary: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!id) {
      setError("شناسه نتیجه نیست.");
      return;
    }
    api<{ assessment: NonNullable<typeof row> }>(`/api/public/site?view=assessment&id=${encodeURIComponent(id)}`)
      .then((data) => setRow(data.assessment))
      .catch((err) => setError(err.message));
  }, [id]);
  return (
    <PublicShell kicker="میلان ویزا · نتیجه ارزیابی" title="نتیجه ارزیابی اولیه" description="این امتیاز از پاسخ‌های همین فرم ساخته شده و پیش‌بینی سفارت نیست.">
      {error ? <div className="banner">{error}</div> : null}
      {row ? (
        <>
          <div className="hero">
            <span className="pill" style={{ background: "rgba(255,255,255,.12)", color: "#e0e7ff" }}>تحلیل فرم تکمیل شد</span>
            <h2 style={{ margin: 0 }}>امتیاز آمادگی پاسخ‌ها: {toFaDigits(row.score)}</h2>
            <p>{row.summary}</p>
          </div>
          <div className="card grid">
            <p>هدف: {row.goal}</p>
            <p>کشور: {row.country}</p>
            <p>زبان: {row.language_level}</p>
            <p>تمکن: {row.funds_note}</p>
            <p>قدم بعدی: درخواست را ثبت کنید و حساب بسازید تا پرونده در دوقلوی دیجیتال دیده شود.</p>
            <div className="action-bar">
              <a className="btn" href="/register">ساخت حساب و دیدن پرونده</a>
              <a className="btn secondary" href="/apply">ثبت درخواست</a>
            </div>
          </div>
        </>
      ) : null}
    </PublicShell>
  );
}

export default function AssessmentResultsPage() {
  return (
    <Suspense fallback={<div className="card" style={{ margin: 24 }}>در حال خواندن نتیجه...</div>}>
      <Results />
    </Suspense>
  );
}
