"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

export default function EmbassyTrackerPage() {
  const [cases, setCases] = useState<{ id: string; code: string; title: string; stage: string; embassy_at: string | null }[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ cases: typeof cases }>("/api/site?view=embassy").then((data) => setCases(data.cases)).catch((err) => setError(err.message));
  }, []);
  return (
    <div>
      <PageHeader title="پیگیری وقت سفارت" description="فقط وقت‌هایی که در پرونده ثبت شده نمایش داده می‌شود." />
      <div className="banner">ردیاب زنده نوبت سفارت به سامانه سفارت وصل نیست.</div>
      {error ? <div className="banner">{error}</div> : null}
      {cases.length === 0 ? <EmptyState title="وقت سفارتی در پرونده‌ها ثبت نشده" /> : null}
      {cases.map((item) => (
        <Link key={item.id} href={`/cases/${item.id}`} className="card" style={{ display: "block", marginTop: 8 }}>
          <strong>{item.title}</strong>
          <div className="muted">{item.code} · {formatJalali(item.embassy_at, true)}</div>
        </Link>
      ))}
    </div>
  );
}
