"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord } from "@/lib/format";
import { STAGES, labelOf } from "@/lib/catalog";

export default function PortalPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<{
    lead: { full_name: string; stage: string } | null;
    case: { title: string; stage: string; status_note: string | null } | null;
    checklist: { id: string; person_label: string; item_label: string; status: string }[];
    documents: { id: string; filename: string; kind: string }[];
    contract: { title: string; body: string; status: string } | null;
  } | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    api<NonNullable<typeof data>>(`/api/portal/${params.token}`).then(setData).catch((err) => setError(err.message));
  }, [params.token]);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری صفحه متقاضی...</p>;
  return (
    <div className="grid" style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="card">
        <h1>صفحه متقاضی میلان ویزا</h1>
        <p>{data.lead?.full_name}</p>
        <p className="muted">{data.case?.title} · {data.case?.status_note}</p>
      </div>
      <div className="card">
        <h3>چک‌لیست مدارک</h3>
        {data.checklist.length ? data.checklist.map((row) => <div key={row.id}>{row.person_label} · {row.item_label} · {faWord(row.status)}</div>) : <p className="muted">موردی در چک‌لیست نیست.</p>}
        <h3>مدارک بارگذاری‌شده</h3>
        {(data.documents ?? []).length ? (data.documents ?? []).map((row) => <div key={row.id}>{row.filename}</div>) : <p className="muted">هنوز مدرکی بارگذاری نشده است.</p>}
        <label className="btn secondary" style={{ marginTop: 8 }}>
          انتخاب فایل مدرک
          <input type="file" hidden accept="image/png,image/jpeg,image/webp,application/pdf" onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.set("file", file);
          form.set("kind", "other");
          await api(`/api/portal/${params.token}`, { method: "POST", body: form });
          const next = await api<NonNullable<typeof data>>(`/api/portal/${params.token}`);
          setData(next);
        }} />
        </label>
      </div>
      {data.contract ? (
        <div className="card">
          <h3>{data.contract.title}</h3>
          <p>{data.contract.body}</p>
          <p>وضعیت: {faWord(data.contract.status)}</p>
          <p className="muted">مرحله پرونده: {labelOf(STAGES, data.case?.stage)}</p>
          <input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام برای پذیرش قرارداد" />
          <button className="btn" style={{ marginTop: 8 }} onClick={async () => { await api(`/api/portal/${params.token}`, { method: "POST", body: JSON.stringify({ signer_name: name }) }); const next = await api<NonNullable<typeof data>>(`/api/portal/${params.token}`); setData(next); }}>پذیرش قرارداد</button>
        </div>
      ) : null}
    </div>
  );
}
