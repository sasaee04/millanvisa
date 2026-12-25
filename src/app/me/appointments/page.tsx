"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

export default function ApplicantAppointmentsPage() {
  const [rows, setRows] = useState<{ id: string; starts_at: string; status: string; channel: string }[]>([]);
  const [embassy, setEmbassy] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ appointments: typeof rows; embassy_at: string | null }>("/api/applicant/appointments")
      .then((data) => { setRows(data.appointments); setEmbassy(data.embassy_at); })
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>نوبت‌ها</h1>
          <p className="muted">نوبت مشاوره و وقت سفارت ثبت‌شده برای پرونده شما.</p>
        </div>
        <a className="btn" href="/book">رزرو مشاوره</a>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card">وقت سفارت: {embassy ? formatJalali(embassy, true) : "ثبت نشده"}</div>
      {rows.length === 0 ? <div className="card"><p>نوبت مشاوره‌ای ثبت نشده است.</p></div> : null}
      {rows.map((row) => (
        <div key={row.id} className="card">{formatJalali(row.starts_at, true)} · {row.status} · {row.channel}</div>
      ))}
    </div>
  );
}
