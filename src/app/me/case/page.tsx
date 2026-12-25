"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";
import { STAGES, labelOf } from "@/lib/catalog";

export default function ApplicantCasePage() {
  const [data, setData] = useState<{
    lead: { full_name: string; stage: string; code: string } | null;
    case: { id: string; code: string; title: string; stage: string; status_note: string | null } | null;
    requests: { tracking_code: string; process_name: string; status: string; created_at: string }[];
    checklist: { id: string; item_label: string; status: string }[];
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<NonNullable<typeof data>>("/api/applicant/case").then(setData).catch((err) => setError(err.message));
  }, []);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال خواندن پرونده...</p>;
  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>پرونده من</h1>
          <p className="muted">وضعیت درخواست و پرونده از داده ثبت‌شده خوانده می‌شود.</p>
        </div>
        <Link className="btn" href="/me">بازگشت به دوقلو</Link>
      </div>
      {!data.case && data.requests.length === 0 ? (
        <div className="card">
          <p>هنوز درخواستی ثبت نشده است.</p>
          <Link className="btn" href="/apply">ثبت درخواست</Link>
        </div>
      ) : null}
      {data.case ? (
        <div className="card">
          <h2>{data.case.title}</h2>
          <p>{toFaDigits(data.case.code)} · {labelOf(STAGES, data.case.stage)}</p>
          <p className="muted">{data.case.status_note || "یادداشت وضعیتی ثبت نشده است."}</p>
        </div>
      ) : null}
      {data.requests.map((row) => (
        <div key={row.tracking_code} className="card">
          <strong>{row.process_name}</strong>
          <div className="muted">{row.tracking_code} · {row.status} · {formatJalali(row.created_at, true)}</div>
        </div>
      ))}
    </div>
  );
}
