"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalaliMonth, fromFaDigits, toFaDigits } from "@/lib/format";
import { toGregorian } from "jalaali-js";
import { JalaliDatePicker } from "@/components/ui";

type Report = {
  sla: number;
  returnRate: number;
  open: number;
  matrix: { id: string; label: string; count: number; overdue: number; adherence: number; avgDays: number; bottleneck: boolean }[];
  workload: { team: string; name: string; n: number }[];
  trend: { month: string; n: number }[];
  widgets: string[];
};

function jalaliToIso(value: string) {
  const parts = fromFaDigits(value).split(/[/-]/).map(Number);
  if (parts.length !== 3 || parts.some((item) => !item)) return "";
  const g = toGregorian(parts[0], parts[1], parts[2]);
  return `${g.gy}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
}

const WIDGETS = [
  ["sla", "رعایت SLA"],
  ["bottleneck", "گلوگاه"],
  ["returns", "نرخ برگشت"],
  ["workload", "بار کاری"],
  ["trend", "روند ماهانه"],
] as const;

export default function AdminReportsPage() {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  async function load(nextFrom = from, nextTo = to) {
    const start = jalaliToIso(nextFrom);
    const end = jalaliToIso(nextTo);
    const query = start && end ? `?from=${start}&to=${end}` : "";
    setData(await api<Report>(`/api/admin/reports${query}`));
  }
  useEffect(() => { load("", "").catch((err) => setError(err.message)); }, []);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال ساخت گزارش...</p>;
  const on = (id: string) => data.widgets.includes(id);

  return (
    <div className="grid">
      <div className="topbar">
        <div><h1>گزارش‌ساز</h1><p className="muted">عملکرد فرایند، گلوگاه، برگشت و بار کاری. خروجی CSV و چاپ PDF.</p></div>
        <div className="action-bar">
          <a className="btn secondary" href={`/api/admin/reports?format=csv${jalaliToIso(from) && jalaliToIso(to) ? `&from=${jalaliToIso(from)}&to=${jalaliToIso(to)}` : ""}`}>خروجی CSV</a>
          <button className="btn secondary" onClick={() => window.print()}>چاپ / PDF</button>
        </div>
      </div>
      <div className="card action-bar">
        <label className="field">از تاریخ شمسی<JalaliDatePicker value={from} onChange={setFrom} /></label>
        <label className="field">تا تاریخ شمسی<JalaliDatePicker value={to} onChange={setTo} placeholder="۱۴۰۵/۱۲/۲۹" /></label>
        <button className="btn secondary" onClick={() => load().catch((err) => setError(err.message))}>اعمال بازه</button>
      </div>
      <div className="chips">
        {WIDGETS.map(([id, label]) => (
          <button key={id} className={`chip ${on(id) ? "on" : ""}`} onClick={async () => {
            const widgets = on(id) ? data.widgets.filter((item) => item !== id) : [...data.widgets, id];
            await api("/api/admin/reports", { method: "PATCH", body: JSON.stringify({ widgets }) });
            await load();
          }}>{label}</button>
        ))}
      </div>
      {on("sla") ? <div className="grid kpis"><div className="card"><div className="muted">رعایت SLA</div><strong>{toFaDigits(data.sla)}٪</strong></div><div className="card"><div className="muted">کار باز</div><strong>{toFaDigits(data.open)}</strong></div></div> : null}
      {on("returns") ? <div className="card"><div className="muted">نرخ برگشت کارتابل</div><strong>{toFaDigits(data.returnRate)}٪</strong></div> : null}
      {on("bottleneck") ? <div className="card table-wrap"><h3>ماتریس مرحله و گلوگاه</h3><table className="table"><thead><tr><th>مرحله</th><th>تعداد</th><th>SLA گذشته</th><th>رعایت</th><th>میانگین روز</th></tr></thead><tbody>{data.matrix.map((row) => <tr key={row.id}><td>{row.label}{row.bottleneck ? " · گلوگاه" : ""}</td><td>{toFaDigits(row.count)}</td><td>{toFaDigits(row.overdue)}</td><td>{toFaDigits(row.adherence)}٪</td><td>{toFaDigits(row.avgDays)}</td></tr>)}</tbody></table></div> : null}
      {on("workload") ? <div className="card"><h3>بار کاری تیم و کاربر</h3>{data.workload.map((row) => <div key={`${row.team}-${row.name}`}>{row.team} · {faWord(row.name)}: {toFaDigits(row.n)}</div>)}</div> : null}
      {on("trend") ? <div className="card"><h3>روند ماهانه ثبت</h3>{data.trend.map((row) => <div key={row.month}>{formatJalaliMonth(row.month)} · {toFaDigits(row.n)}</div>)}</div> : null}
    </div>
  );
}
