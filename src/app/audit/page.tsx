"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

type Row = { id: string; actor: string; action: string; entity: string; summary: string; before_data: unknown; after_data: unknown; created_at: string };

export default function AuditPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { api<{ rows: Row[] }>("/api/audit").then((data) => setRows(data.rows)).catch((err) => setError(err.message)); }, []);
  if (error) return <div className="banner">{error}</div>;
  return (
    <div className="grid">
      <div className="topbar"><div><h1>گزارش تغییرات</h1><p className="muted">چه کسی، چه چیزی، چه زمانی، همراه با قبل و بعد در صورت ثبت.</p></div></div>
      {rows.map((row) => (
        <div key={row.id} className="card">
          <strong>{row.actor}</strong> · {row.action} · {row.entity}
          <p>{row.summary}</p>
          <div className="muted">{formatJalali(row.created_at, true)}</div>
          {row.before_data || row.after_data ? <pre className="ai-out">{JSON.stringify({ before: row.before_data, after: row.after_data }, null, 2)}</pre> : null}
        </div>
      ))}
    </div>
  );
}
