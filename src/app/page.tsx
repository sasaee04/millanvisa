"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/client";
import { SOURCES, labelOf } from "@/lib/catalog";
import { formatEuro, formatJalali, localizeStageWords, toFaDigits } from "@/lib/format";
import type { Activity, CaseRecord, Lead } from "@/lib/types";

type Dash = {
  stats: {
    totals: { leads: number; cases: number; newThisWeek: number; pipelineValue: number; overdue: number };
    kpis: {
      avgFirstResponseHours: number | null;
      qualifiedRate: number;
      consultRate: number;
      contractRate: number;
      avgDocsDays: number | null;
      deficientRate: number;
      overdue: number;
      outcomeRate: number;
      avgSatisfaction: number | null;
      referrals: number;
    };
    byStage: { id: string; label: string; count: number }[];
    sources: { id: string; count: number }[];
    conversions: { from: string; to: string; rate: number }[];
    timePerStage: { label: string; days: number }[];
    pipelineByStage: { label: string; value: number }[];
  };
  activities: Activity[];
  leads: Lead[];
  cases: CaseRecord[];
};

const COLORS = ["#8d3a4c", "#c4a574", "#2f7d57", "#d07a3a", "#6b4c7a", "#3d6b8a", "#a35d5d"];

export default function DashboardPage() {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const [report, setReport] = useState("");
  const [busy, setBusy] = useState(false);
  const [intel, setIntel] = useState<{
    stalled: { lead_id: string; customer_name: string; deal_title: string; days_since_proposal: number; risk_level: string; stall_reason: string; value_eur: number; is_sample?: boolean }[];
    at_risk: { lead_id: string; name: string; risk_label: string; reason: string; next_best_action: string; is_sample: boolean }[];
    pending_agent_actions: number;
    weighted_pipeline_eur: number;
  } | null>(null);

  useEffect(() => {
    api<Dash>("/api/dashboard").then(setData).catch((err) => setError(err.message));
    api<NonNullable<typeof intel>>("/api/intelligence").then(setIntel).catch(() => setIntel(null));
  }, []);

  async function weeklyReport() {
    setBusy(true);
    try {
      const result = await api<{ text: string }>("/api/ai/skill", {
        method: "POST",
        body: JSON.stringify({ skill: "case-status-report" }),
      });
      setReport(result.text);
    } catch (err) {
      setReport(err instanceof Error ? err.message : "گزارش ساخته نشد");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری داشبورد...</p>;
  const { stats } = data;
  const sourceData = stats.sources.map((s) => ({ name: labelOf(SOURCES, s.id), value: s.count }));

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>داشبورد مدیریتی</h1>
          <p className="muted">شاخص‌ها از داده‌های همین سامانه محاسبه می‌شوند. ردیف‌های نمونه با برچسب مشخص شده‌اند.</p>
        </div>
        <button className="btn" disabled={busy} onClick={weeklyReport}>
          گزارش هفتگی وضعیت
        </button>
      </div>
      <div className="grid kpis">
        <Kpi label="سرنخ‌ها" value={toFaDigits(stats.totals.leads)} hint={`${toFaDigits(stats.totals.newThisWeek)} مورد در ۷ روز`} />
        <Kpi label="ارزش قیف" value={formatEuro(stats.totals.pipelineValue)} hint="برآورد نمونه، هزینه سایت اعلام نشده" />
        <Kpi label="واجد شرایط" value={`${toFaDigits(stats.kpis.qualifiedRate)}٪`} hint="داغ و گرم از کل سرنخ‌ها" />
        <Kpi label="پرونده عقب‌افتاده" value={toFaDigits(stats.kpis.overdue)} hint="موعد گذشته و هنوز باز" />
        <Kpi label="زمان اولین پاسخ" value={stats.kpis.avgFirstResponseHours == null ? "—" : `${toFaDigits(stats.kpis.avgFirstResponseHours)} ساعت`} />
        <Kpi label="تبدیل به مشاوره" value={`${toFaDigits(stats.kpis.consultRate)}٪`} />
        <Kpi label="مشاوره به قرارداد" value={`${toFaDigits(stats.kpis.contractRate)}٪`} />
        <Kpi label="نتیجه پرونده‌ها" value={`${toFaDigits(stats.kpis.outcomeRate)}٪`} hint="تأیید از تعیین‌تکلیف‌شده‌ها" />
        <Kpi label="زمان جمع‌آوری مدارک" value={stats.kpis.avgDocsDays == null ? "—" : `${toFaDigits(stats.kpis.avgDocsDays)} روز`} />
        <Kpi label="نقص مدارک" value={`${toFaDigits(stats.kpis.deficientRate)}٪`} />
        <Kpi label="رضایت" value={stats.kpis.avgSatisfaction == null ? "—" : toFaDigits(stats.kpis.avgSatisfaction)} />
        <Kpi label="سرنخ معرفی‌شده" value={toFaDigits(stats.kpis.referrals)} />
        <Kpi label="ارزش وزنی قیف" value={intel ? formatEuro(intel.weighted_pipeline_eur) : "—"} hint="ارزش × احتمال برد" />
        <Kpi label="صف تأیید" value={intel ? toFaDigits(intel.pending_agent_actions) : "—"} hint="پیشنهاد در انتظار تأیید انسانی" />
      </div>
      {intel ? (
        <div className="grid charts">
          <div className="card">
            <h3>فرصت‌های معطل</h3>
            {intel.stalled.length === 0 ? <p className="muted">پیشنهاد معطلی در ۹۰ روز اخیر نیست.</p> : null}
            {intel.stalled.slice(0, 6).map((item) => (
              <div key={item.lead_id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/leads/${item.lead_id}`}><strong>{item.customer_name}</strong></Link> {item.is_sample ? <span className="sample">نمونه</span> : null}
                <div className="muted">{item.deal_title} · {toFaDigits(item.days_since_proposal)} روز · {formatEuro(item.value_eur)}</div>
                <div className="muted">{item.stall_reason}</div>
              </div>
            ))}
          </div>
          <div className="card">
            <h3>مشتریان در معرض ریزش و اقدام بعدی</h3>
            {intel.at_risk.length === 0 ? <p className="muted">مورد پرریسکی ثبت نشده است.</p> : null}
            {intel.at_risk.map((item) => (
              <div key={item.lead_id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/leads/${item.lead_id}`}><strong>{item.name}</strong></Link> {item.is_sample ? <span className="sample">نمونه</span> : null}
                <div className="muted">{item.risk_label}: {item.reason}</div>
                <div>اقدام بعدی: {item.next_best_action}</div>
              </div>
            ))}
            {intel.pending_agent_actions ? <p><Link href="/approvals">رفتن به صف تأیید</Link></p> : null}
          </div>
        </div>
      ) : null}
      <div className="grid charts">
        <div className="card">
          <h3>تبدیل مراحل قیف</h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={stats.byStage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => toFaDigits(v)} />
                <Tooltip formatter={(v) => toFaDigits(Number(v))} />
                <Bar dataKey="count" fill="#702838" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>منبع سرنخ‌ها</h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={sourceData} dataKey="value" nameKey="name" outerRadius={90}>
                  {sourceData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>زمان ماندن در مرحله (روز)</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={stats.timePerStage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => toFaDigits(v)} />
                <Tooltip formatter={(v) => toFaDigits(Number(v))} />
                <Bar dataKey="days" name="روز" fill="#8d3a4c" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>ارزش قیف درآمد</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={stats.pipelineByStage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => toFaDigits(v)} />
                <Tooltip formatter={(v) => formatEuro(Number(v))} />
                <Bar dataKey="value" fill="#c4a574" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      {report ? (
        <div className="card">
          <h3>گزارش وضعیت</h3>
          <textarea className="ai-out" rows={12} value={report} onChange={(e) => setReport(e.target.value)} />
        </div>
      ) : null}
      <div className="card">
        <h3>آخرین فعالیت‌ها</h3>
        {data.activities.map((item) => (
          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <span>
              {localizeStageWords(item.summary)} {item.lead_id ? <Link href={`/leads/${item.lead_id}`}>مشاهده</Link> : null}
            </span>
            <span className="muted">{formatJalali(item.created_at, true)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card">
      <div className="muted">{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{value}</div>
      {hint ? <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{hint}</div> : null}
    </div>
  );
}
