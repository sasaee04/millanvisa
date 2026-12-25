"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { toFaDigits } from "@/lib/format";
import { PageHeader } from "@/components/ui";

export default function SeoPage() {
  const [reports, setReports] = useState<{ url: string; status: number; ms?: number; title?: string; description?: string; h1?: string[]; hints?: string[] }[]>([]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="grid">
      <PageHeader
        title="سئو milan-visa.com"
        description="ممیزی صفحه، بریف محتوا و پیشنهاد لینک داخلی. جست‌وجوی گوگل در Gemini استفاده نمی‌شود."
        actions={<button className="btn" onClick={async () => { const data = await api<{ reports: typeof reports; keywords: string[]; internalLinks: string[] }>("/api/seo"); setReports(data.reports); setKeywords(data.keywords); setLinks(data.internalLinks); }}>اجرای ممیزی</button>}
      />
      <div className="grid kpis">
        <div className="kpi-tile"><span>صفحه‌های ممیزی‌شده</span><strong>{toFaDigits(reports.length)}</strong></div>
        <div className="kpi-tile"><span>کلیدواژه پیشنهادی</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(keywords.length)}</strong></div>
        <div className="kpi-tile"><span>لینک داخلی</span><strong>{toFaDigits(links.length)}</strong></div>
      </div>
      {reports.map((report) => (
        <div key={report.url} className="card">
          <strong>{report.url}</strong>
          <div className="muted">وضعیت {toFaDigits(report.status)} · {report.ms ? `${toFaDigits(report.ms)} میلی‌ثانیه` : ""}</div>
          <div>عنوان: {report.title || "—"}</div>
          <div>توضیح: {report.description || "—"}</div>
          <div>H1: {(report.h1 ?? []).join(" | ") || "—"}</div>
          {(report.hints ?? []).map((hint) => <div key={hint} className="muted">{hint}</div>)}
        </div>
      ))}
      {keywords.length ? <div className="card"><h3>کلیدواژه‌های فارسی پیشنهادی</h3>{keywords.map((word) => <div key={word}>{word}</div>)}</div> : null}
      {links.length ? <div className="card"><h3>پیشنهاد لینک داخلی</h3>{links.map((href) => <div key={href}>{href}</div>)}</div> : null}
      <div className="card">
        <h3>بریف و مقاله</h3>
        <button className="btn" onClick={async () => {
          try {
            const result = await api<{ text: string }>("/api/ai/skill", { method: "POST", body: JSON.stringify({ skill: "marketing-content-calendar", extra: "برای سئو milan-visa.com یک بریف مقاله فارسی درباره اقامت تمکن مالی اسپانیا بنویس، با پیشنهاد لینک داخلی و بدون تضمین ویزا." }) });
            setBrief(result.text);
          } catch (err) {
            setError(err instanceof Error ? err.message : "بریف ساخته نشد");
          }
        }}>ساخت بریف محتوا</button>
        {error ? <p style={{ color: "var(--hot)" }}>{error}</p> : null}
        {brief ? <textarea className="ai-out" rows={12} value={brief} onChange={(e) => setBrief(e.target.value)} /> : null}
      </div>
    </div>
  );
}
