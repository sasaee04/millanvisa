"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { STAGES, SOURCES, labelOf } from "@/lib/catalog";
import { formatEuro, formatJalaliLong, toFaDigits } from "@/lib/format";
import { Funnel, PageHeader, SkeletonBlock } from "@/components/ui";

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
  if (!data) return <SkeletonBlock rows={5} />;
  return (
    <div className="grid">
      <PageHeader
        title="گزارش مدیریتی"
        description="قیف، منبع، مشاور، کوهورت، پیش‌بینی وزن‌دار، سن مطالبات و بازگشت بازاریابی."
        actions={
          <>
            <a className="btn secondary" href="/api/reports?format=excel">خروجی اکسل</a>
            <button className="btn" onClick={() => window.print()}>چاپ / PDF</button>
          </>
        }
      />
      <div className="grid kpis">
        <div className="kpi-tile"><span>پیش‌بینی درآمد قیف</span><strong>{formatEuro(data.forecast)}</strong></div>
        <div className="kpi-tile"><span>مطالبات جاری</span><strong style={{ color: "var(--brand)" }}>{formatEuro(data.aging.current)}</strong></div>
        <div className="kpi-tile"><span>معوق تا ۳۰ روز</span><strong style={{ color: "var(--ok)" }}>{formatEuro(data.aging.d30)}</strong></div>
        <div className="kpi-tile"><span>معوق ۹۰+</span><strong style={{ color: "var(--hot)" }}>{formatEuro(data.aging.d90)}</strong></div>
      </div>
      <div className="card">
        <h3>قیف مراحل</h3>
        <Funnel rows={data.funnel.map((row) => ({ label: labelOf(STAGES, row.stage), count: row.count }))} />
        {data.funnel.map((row) => <div key={row.stage} className="muted">{labelOf(STAGES, row.stage)} · سهم {toFaDigits(row.rate)}٪ · تبدیل از مرحله قبل {toFaDigits(row.conversion)}٪</div>)}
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
