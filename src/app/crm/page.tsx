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
import { AlertTriangle, Clock3, Filter, Inbox, Percent, Users, Wallet } from "lucide-react";
import { api } from "@/lib/client";
import { SOURCES, labelOf } from "@/lib/catalog";
import { formatEuro, formatJalali, localizeStageWords, toFaDigits } from "@/lib/format";
import { useChartTheme } from "@/lib/chartTheme";
import type { Activity, CaseRecord, Lead } from "@/lib/types";
import { Funnel, SkeletonBlock, StatCard, Timeline } from "@/components/ui";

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

type Today = {
  tasks: { id: string; title: string; due_at: string | null; lead_id: string | null; lead_name: string | null; assignee_name: string | null }[];
};

export default function DashboardPage() {
  const chart = useChartTheme();
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const [report, setReport] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("کارشناس");
  const [today, setToday] = useState<Today | null>(null);
  const [home, setHome] = useState<{
    tasks: { id: string; title: string; lead_id: string | null; lead_name: string | null }[];
    stale: { id: string; full_name: string; stage: string }[];
    approvals: { id: string; title: string }[];
    payments: { id: string; code: string; title: string; full_name: string | null; lead_id: string | null; total_eur: number; paid_eur: number }[];
    waiting: { id: string; code: string; title: string; full_name: string | null; stage: string }[];
  } | null>(null);
  const [intel, setIntel] = useState<{
    stalled: { lead_id: string; customer_name: string; deal_title: string; days_since_proposal: number; risk_level: string; stall_reason: string; value_eur: number; is_sample?: boolean }[];
    at_risk: { lead_id: string; name: string; risk_label: string; reason: string; next_best_action: string; is_sample: boolean }[];
    pending_agent_actions: number;
    weighted_pipeline_eur: number;
  } | null>(null);

  useEffect(() => {
    api<Dash>("/api/dashboard").then(setData).catch((err) => setError(err.message));
    api<NonNullable<typeof intel>>("/api/intelligence").then(setIntel).catch(() => setIntel(null));
    api<{ staff: { name: string } }>("/api/me").then((me) => setName(me.staff.name)).catch(() => undefined);
    api<Today>("/api/os?view=today").then(setToday).catch(() => setToday(null));
    api<NonNullable<typeof home>>("/api/crm/home").then(setHome).catch(() => setHome(null));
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
  if (!data) return <SkeletonBlock rows={6} />;
  const { stats } = data;
  const sourceData = stats.sources.map((s) => ({ name: labelOf(SOURCES, s.id), value: s.count }));
  const hour = new Date().getHours();
  const greet = hour < 12 ? "صبح بخیر" : hour < 17 ? "روز بخیر" : "عصر بخیر";
  const spark = stats.byStage.map((row) => row.count);

  return (
    <div className="grid">
      <section className="hero">
        <div className="muted" style={{ color: "rgba(248,250,252,.78)" }}>خانه کار امروز</div>
        <h1>{greet}، {name}</h1>
        <p>کارهای امروز، سرنخ‌های تازه، پرونده‌های منتظر، تأییدها و پرداخت‌های باز از داده واقعی سامانه خوانده می‌شود.</p>
        <div className="action-bar" style={{ marginTop: 8 }}>
          <Link className="btn" href="/today">کار امروز</Link>
        </div>
      </section>
      <div className="grid charts">
        <div className="card">
          <h3>وظایف امروز من</h3>
          {!home ? <p className="muted">در حال خواندن...</p> : null}
          {home && home.tasks.length === 0 ? <p className="muted">وظیفه بازی برای امروز نیست. <Link href="/tasks">فهرست وظایف</Link></p> : null}
          {home?.tasks.slice(0, 6).map((task) => (
            <div key={task.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{task.title}</strong>
              <div>{task.lead_id ? <Link className="btn secondary" href={`/leads/${task.lead_id}`}>باز کردن</Link> : <Link href="/tasks">وظایف</Link>}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>سرنخ‌های نیازمند تماس</h3>
          {home && home.stale.length === 0 ? <p className="muted">سرنخ راکدی نیست. <Link href="/leads">سرنخ‌ها</Link></p> : null}
          {home?.stale.slice(0, 6).map((lead) => (
            <div key={lead.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{lead.full_name}</strong>
              <div><Link className="btn secondary" href={`/leads/${lead.id}`}>تماس و پیگیری</Link></div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>پرونده‌های منتظر من</h3>
          {home && home.waiting.length === 0 ? <p className="muted">پرونده منتظری نیست. <Link href="/cases">پرونده‌ها</Link></p> : null}
          {home?.waiting.map((item) => (
            <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{item.title}</strong>
              <div><Link className="btn secondary" href={`/cases/${item.id}`}>باز کردن پرونده</Link></div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>تأییدها</h3>
          {home && home.approvals.length === 0 ? <p className="muted">موردی در صف تأیید نیست. <Link href="/approvals">صف تأیید</Link></p> : null}
          {home?.approvals.map((item) => (
            <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{item.title}</strong>
              <div><Link className="btn secondary" href="/approvals">بررسی</Link></div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>پرداخت‌های باز</h3>
          {home && home.payments.length === 0 ? <p className="muted">پرداخت بازی نیست. <Link href="/finance">مالی</Link></p> : null}
          {home?.payments.map((item) => (
            <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{item.title}</strong>
              <div className="muted">{item.full_name ?? "بدون نام"} · مانده {item.total_eur - item.paid_eur}</div>
              <Link className="btn secondary" href="/finance">پیگیری پرداخت</Link>
            </div>
          ))}
        </div>
      </div>
      <div className="grid kpis">
        <StatCard label="سرنخ‌ها" value={toFaDigits(stats.totals.leads)} hint={`${toFaDigits(stats.totals.newThisWeek)} مورد در ۷ روز`} icon={<Users size={18} />} trend={{ label: `${toFaDigits(stats.totals.newThisWeek)} سرنخ تازه`, dir: "up" }} spark={spark} />
        <StatCard label="ارزش قیف" value={formatEuro(stats.totals.pipelineValue)} hint="برآورد نمونه، هزینه سایت اعلام نشده" icon={<Wallet size={18} />} />
        <StatCard label="واجد شرایط" value={`${toFaDigits(stats.kpis.qualifiedRate)}٪`} hint="داغ و گرم از کل سرنخ‌ها" icon={<Percent size={18} />} />
        <StatCard label="پرونده عقب‌افتاده" value={toFaDigits(stats.kpis.overdue)} hint="موعد گذشته و هنوز باز" icon={<AlertTriangle size={18} />} trend={{ label: stats.kpis.overdue ? "نیاز به پیگیری" : "بدون تأخیر", dir: stats.kpis.overdue ? "down" : "up" }} />
        <StatCard label="زمان اولین پاسخ" value={stats.kpis.avgFirstResponseHours == null ? "—" : `${toFaDigits(stats.kpis.avgFirstResponseHours)} ساعت`} icon={<Clock3 size={18} />} />
        <StatCard label="تبدیل به مشاوره" value={`${toFaDigits(stats.kpis.consultRate)}٪`} icon={<Filter size={18} />} />
        <StatCard label="مشاوره به قرارداد" value={`${toFaDigits(stats.kpis.contractRate)}٪`} />
        <StatCard label="نتیجه پرونده‌ها" value={`${toFaDigits(stats.kpis.outcomeRate)}٪`} hint="تأیید از تعیین‌تکلیف‌شده‌ها" />
        <StatCard label="زمان جمع‌آوری مدارک" value={stats.kpis.avgDocsDays == null ? "—" : `${toFaDigits(stats.kpis.avgDocsDays)} روز`} />
        <StatCard label="نقص مدارک" value={`${toFaDigits(stats.kpis.deficientRate)}٪`} />
        <StatCard label="رضایت" value={stats.kpis.avgSatisfaction == null ? "—" : toFaDigits(stats.kpis.avgSatisfaction)} />
        <StatCard label="سرنخ معرفی‌شده" value={toFaDigits(stats.kpis.referrals)} />
        <StatCard label="ارزش وزنی قیف" value={intel ? formatEuro(intel.weighted_pipeline_eur) : "—"} hint="ارزش × احتمال برد" />
        <StatCard label="صف تأیید" value={intel ? toFaDigits(intel.pending_agent_actions) : "—"} hint="پیشنهاد در انتظار تأیید انسانی" icon={<Inbox size={18} />} />
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>قیف مراحل</h3>
          <Funnel rows={stats.byStage.map((row) => ({ label: row.label, count: row.count }))} />
        </div>
        <div className="card">
          <h3>کار امروز</h3>
          {!today ? <p className="muted">در حال خواندن وظایف...</p> : null}
          {today && today.tasks.length === 0 ? <p className="muted">وظیفه بازی برای امروز نیست.</p> : null}
          {today?.tasks.slice(0, 6).map((task) => (
            <div key={task.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{task.title}</strong>
              <div className="muted">{task.lead_name ?? "بدون سرنخ"} · {formatJalali(task.due_at, true)}</div>
              {task.lead_id ? <Link href={`/leads/${task.lead_id}`}>مشاهده سرنخ</Link> : null}
            </div>
          ))}
          <p><Link href="/today">رفتن به کار امروز</Link></p>
        </div>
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
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.tick }} reversed />
                <YAxis tickFormatter={(v) => toFaDigits(v)} tick={{ fill: chart.tick }} orientation="right" />
                <Tooltip formatter={(v) => toFaDigits(Number(v))} contentStyle={{ background: chart.tooltipBg, color: chart.tooltipInk, borderColor: chart.grid }} />
                <Bar dataKey="count" fill={chart.bar} radius={[8, 8, 0, 0]} />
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
                    <Cell key={i} fill={chart.colors[i % chart.colors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: chart.tooltipBg, color: chart.tooltipInk, borderColor: chart.grid }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>زمان ماندن در مرحله (روز)</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={stats.timePerStage}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.tick }} reversed />
                <YAxis tickFormatter={(v) => toFaDigits(v)} tick={{ fill: chart.tick }} orientation="right" />
                <Tooltip formatter={(v) => toFaDigits(Number(v))} contentStyle={{ background: chart.tooltipBg, color: chart.tooltipInk, borderColor: chart.grid }} />
                <Bar dataKey="days" name="روز" fill={chart.barAlt} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>ارزش قیف درآمد</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={stats.pipelineByStage}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.tick }} reversed />
                <YAxis tickFormatter={(v) => toFaDigits(v)} tick={{ fill: chart.tick }} orientation="right" />
                <Tooltip formatter={(v) => formatEuro(Number(v))} contentStyle={{ background: chart.tooltipBg, color: chart.tooltipInk, borderColor: chart.grid }} />
                <Bar dataKey="value" fill={chart.gold} radius={[8, 8, 0, 0]} />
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
        <Timeline
          items={data.activities.map((item) => ({
            id: item.id,
            title: (
              <span>
                {localizeStageWords(item.summary)} {item.lead_id ? <Link href={`/leads/${item.lead_id}`}>مشاهده</Link> : null}
              </span>
            ),
            meta: formatJalali(item.created_at, true),
          }))}
        />
      </div>
    </div>
  );
}
