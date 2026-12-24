"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Portal = { token: string; is_sample: boolean; full_name: string | null; code: string | null; case_title: string | null };

export default function PortalsPage() {
  const [rows, setRows] = useState<Portal[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ portals: Portal[] }>("/api/portals").then((data) => setRows(data.portals)).catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>پرتال</h1>
          <p className="muted">پیوند صفحه متقاضی برای پیگیری مدارک، قرارداد و پرداخت.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card">
        {rows.length ? rows.map((row) => (
          <div key={row.token} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <Link href={`/p/${row.token}`}>{row.full_name ?? "متقاضی"} · {row.code ?? "بدون کد"}</Link>
            <div className="muted">{row.case_title ?? "بدون پرونده"} {row.is_sample ? "· نمونه" : ""}</div>
          </div>
        )) : <p className="muted">پیوند پرتالی ثبت نشده است.</p>}
      </div>
    </div>
  );
}
