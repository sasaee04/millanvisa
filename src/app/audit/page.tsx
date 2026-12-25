"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

type Row = { id: string; actor: string; action: string; entity: string; summary: string; before_data: unknown; after_data: unknown; created_at: string };

export default function AuditPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => { api<{ rows: Row[] }>("/api/audit").then((data) => setRows(data.rows)).catch((err) => setError(err.message)); }, []);
  if (error) return <div className="banner">{error}</div>;
  const visible = rows.filter((row) => !query.trim() || `${row.actor} ${row.action} ${row.entity} ${row.summary}`.includes(query.trim()));
  return (
    <div className="grid" style={{ gap: 20 }}>
      <PageHeader title="امنیت و تاریخچه فعالیت‌ها" description="رویدادهای ثبت‌شده سامانه. فهرست نشست دستگاه جداگانه نگهداری نمی‌شود." />
      <div className="grid kpis">
        <div className="kpi-tile"><span>رویداد ثبت‌شده</span><strong>{toFaDigits(rows.length)}</strong></div>
        <div className="kpi-tile"><span>عامل یکتا</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(new Set(rows.map((row) => row.actor)).size)}</strong></div>
      </div>
      <div className="card table-wrap" style={{ borderRadius: 24, padding: 0, overflow: "hidden" }}>
        <div style={{ padding: 20, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", borderBottom: "1px solid var(--line)" }}>
          <h3 style={{ margin: 0 }}>تاریخچه تغییرات</h3>
          <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی عامل، عمل یا شرح" />
        </div>
        {visible.length === 0 ? <div style={{ padding: 20 }}><EmptyState title="رویدادی برای نمایش نیست" /></div> : (
          <table className="table">
            <thead><tr><th>عامل</th><th>عمل</th><th>موجودیت</th><th>شرح</th><th>زمان</th></tr></thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id}>
                  <td>{row.actor}</td>
                  <td>{row.action}</td>
                  <td>{row.entity}</td>
                  <td>
                    {row.summary}
                    {row.before_data || row.after_data ? <pre className="ai-out" style={{ minHeight: 0, marginTop: 8 }}>{JSON.stringify({ before: row.before_data, after: row.after_data }, null, 2)}</pre> : null}
                  </td>
                  <td>{formatJalali(row.created_at, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
