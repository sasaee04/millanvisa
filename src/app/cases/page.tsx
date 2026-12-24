"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { CaseRecord } from "@/lib/types";

export default function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ cases: CaseRecord[] }>("/api/cases")
      .then((data) => setCases(data.cases))
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div>
      <div className="topbar">
        <div>
          <h1>پرونده‌ها</h1>
          <p className="muted">از قرارداد تا وقت سفارت و نتیجه نهایی.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>شناسه</th>
              <th>عنوان</th>
              <th>خدمت</th>
              <th>مرحله</th>
              <th>مدارک</th>
              <th>وقت سفارت</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((item) => (
              <tr key={item.id}>
                <td>{toFaDigits(item.code)}</td>
                <td>
                  <Link href={`/cases/${item.id}`}>{item.title}</Link> {item.is_sample ? <span className="sample">نمونه</span> : null}
                </td>
                <td>
                  {labelOf(SERVICES, item.service)} · {labelOf(COUNTRIES, item.country)}
                </td>
                <td>{labelOf(STAGES, item.stage)}</td>
                <td>{item.docs_deficient ? "ناقص" : item.docs_complete ? "کامل" : "در جریان"}</td>
                <td>{formatJalali(item.embassy_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
