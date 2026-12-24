"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { STAGES, SOURCES, labelOf } from "@/lib/catalog";
import { formatEuro, formatJalaliLong, toFaDigits } from "@/lib/format";

type Report = {
  funnel: { stage: string; count: number; rate: number; conversion: number }[];
  bySource: { source: string; leads: number; conversion: number }[];
  leaderboard: { name: string; leads: number; approved: number; conversion: number; pipeline: number }[];
  cohorts: { month: string; leads: number; approved: number }[];
  forecast: number;
  aging: { current: number; d30: number; d60: number; d90: number };
  roi: { campaign: string; source: string; leads: number; revenue: number }[];
};

export default function ReportsPage() {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Report>("/api/reports").then(setData).catch((err) => setError(err.message)); }, []);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال ساخت گزارش مدیریتی...</p>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>گزارش مدیریتی</h1>
          <p className="muted">قیف، منبع، مشاور، کوهورت، پیش‌بینی وزن‌دار، سن مطالبات و بازگشت بازاریابی.</p>
        </div>
        <div className="action-bar">
          <a className="btn secondary" href="/api/reports?format=excel">خروجی اکسل</a>
          <button className="btn" onClick={() => window.print()}>چاپ / PDF</button>
        </div>
      </div>
      <div className="grid kpis">
        <div className="card"><div className="muted">پیش‌بینی درآمد قیف</div><strong>{formatEuro(data.forecast)}</strong></div>
        <div className="card"><div className="muted">مطالبات جاری</div><strong>{formatEuro(data.aging.current)}</strong></div>
        <div className="card"><div className="muted">معوق تا ۳۰ روز</div><strong>{formatEuro(data.aging.d30)}</strong></div>
        <div className="card"><div className="muted">معوق ۹۰+</div><strong>{formatEuro(data.aging.d90)}</strong></div>
      </div>
      <div className="card">
        <h3>قیف مراحل</h3>
        {data.funnel.map((row) => <div key={row.stage}>{labelOf(STAGES, row.stage)} · {toFaDigits(row.count)} · سهم {toFaDigits(row.rate)}٪ · تبدیل از مرحله قبل {toFaDigits(row.conversion)}٪</div>)}
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>تبدیل منبع</h3>
          {data.bySource.map((row) => <div key={row.source}>{labelOf(SOURCES, row.source)} · {toFaDigits(row.leads)} سرنخ · {toFaDigits(row.conversion)}٪</div>)}
          <h3>جدول مشاوران</h3>
          {data.leaderboard.map((row) => <div key={row.name}>{row.name} · تأیید {toFaDigits(row.approved)} · تبدیل {toFaDigits(row.conversion)}٪ · قیف {formatEuro(row.pipeline)}</div>)}
        </div>
        <div className="card">
          <h3>کوهورت ماه ورود</h3>
          {data.cohorts.map((row) => <div key={row.month}>{row.month === "نامشخص" ? row.month : formatJalaliLong(`${row.month}-15T12:00:00Z`).replace(/^[۰-۹]+ /, "")} · {toFaDigits(row.leads)} سرنخ · تأیید {toFaDigits(row.approved)}</div>)}
          <h3>بازگشت بازاریابی</h3>
          {data.roi.map((row) => <div key={row.campaign + row.source}>{row.campaign} · {row.source === "website" ? "وب‌سایت" : labelOf(SOURCES, row.source)} · {formatEuro(row.revenue)}</div>)}
        </div>
      </div>
    </div>
  );
}
