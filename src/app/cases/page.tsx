"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { CaseRecord } from "@/lib/types";
import { PageHeader, SkeletonBlock, StatusPill, TableFrame, usePaged } from "@/components/ui";

export default function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ cases: CaseRecord[] }>("/api/cases")
      .then((data) => setCases(data.cases))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  const paged = usePaged(cases, 12);
  return (
    <div>
      <PageHeader title="پرونده‌ها" description="از قرارداد تا وقت سفارت و نتیجه نهایی." />
      {error ? <div className="banner">{error}</div> : null}
      {loading ? <SkeletonBlock rows={5} /> : (
        <TableFrame total={paged.total} page={paged.page} pageSize={paged.pageSize} onPage={paged.setPage} empty={cases.length === 0}>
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
              {paged.slice.map((item) => (
                <tr key={item.id}>
                  <td>{toFaDigits(item.code)}</td>
                  <td>
                    <Link href={`/cases/${item.id}`}>{item.title}</Link> {item.is_sample ? <span className="sample">نمونه</span> : null}
                  </td>
                  <td>
                    {labelOf(SERVICES, item.service)} · {labelOf(COUNTRIES, item.country)}
                  </td>
                  <td><StatusPill>{labelOf(STAGES, item.stage)}</StatusPill></td>
                  <td>
                    <StatusPill tone={item.docs_deficient ? "hot" : item.docs_complete ? "ok" : "warn"}>
                      {item.docs_deficient ? "ناقص" : item.docs_complete ? "کامل" : "در جریان"}
                    </StatusPill>
                  </td>
                  <td>{formatJalali(item.embassy_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}
    </div>
  );
}
