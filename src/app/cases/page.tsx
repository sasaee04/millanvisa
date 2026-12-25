"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { CaseRecord } from "@/lib/types";
import { SkeletonBlock, StatusPill } from "@/components/ui";

export default function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  useEffect(() => {
    api<{ cases: CaseRecord[] }>("/api/cases")
      .then((data) => setCases(data.cases))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  const visible = useMemo(() => {
    const needle = query.trim();
    if (!needle) return cases;
    return cases.filter((item) => `${item.title} ${item.code} ${item.owner_name ?? ""}`.includes(needle));
  }, [cases, query]);
  const pending = cases.filter((item) => !item.docs_complete && item.stage !== "approved" && item.stage !== "lost").length;
  const approved = cases.filter((item) => item.stage === "approved" || item.outcome === "approved").length;
  const deficient = cases.filter((item) => item.docs_deficient).length;

  return (
    <div className="grid" style={{ gap: 24 }}>
      <div className="topbar">
        <div>
          <h1>مدیریت پرونده‌های کاربران</h1>
          <p className="muted">لیست درخواست‌های ویزا ثبت‌شده در سامانه. عددها از همین فهرست است.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid kpis">
        <div className="kpi-tile"><span>کل پرونده‌ها</span><strong>{toFaDigits(cases.length)}</strong></div>
        <div className="kpi-tile"><span>در جریان</span><strong style={{ color: "var(--warn)" }}>{toFaDigits(pending)}</strong></div>
        <div className="kpi-tile"><span>تأییدشده</span><strong style={{ color: "var(--ok)" }}>{toFaDigits(approved)}</strong></div>
        <div className="kpi-tile"><span>نقص مدارک</span><strong style={{ color: "var(--hot)" }}>{toFaDigits(deficient)}</strong></div>
      </div>
      {loading ? <SkeletonBlock rows={5} /> : (
        <div className="table-card">
          <div style={{ padding: 20, borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>آخرین پرونده‌ها</h2>
            <input className="search" style={{ maxWidth: 260 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی عنوان یا شماره پرونده..." />
          </div>
          {visible.length === 0 ? <p className="muted" style={{ padding: 24 }}>پرونده‌ای با این جستجو نیست.</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>پرونده</th>
                    <th>نوع ویزا</th>
                    <th>تاریخ ثبت</th>
                    <th>وضعیت</th>
                    <th>مدارک</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div className="muted">{toFaDigits(item.code)}</div>
                        {item.is_sample ? <span className="sample">نمونه</span> : null}
                      </td>
                      <td>{labelOf(SERVICES, item.service)} · {labelOf(COUNTRIES, item.country)}</td>
                      <td className="muted">{formatJalali(item.created_at)}</td>
                      <td><StatusPill>{labelOf(STAGES, item.stage)}</StatusPill></td>
                      <td>
                        <StatusPill tone={item.docs_deficient ? "hot" : item.docs_complete ? "ok" : "warn"}>
                          {item.docs_deficient ? "نقص مدارک" : item.docs_complete ? "کامل" : "در جریان"}
                        </StatusPill>
                      </td>
                      <td>
                        <Link className="btn ghost" href={`/cases/${item.id}`}>بررسی پرونده</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
