"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { DOC_KINDS } from "@/lib/catalog";

export default function ApplicantDocumentsPage() {
  const [docs, setDocs] = useState<{ id: string; filename: string; kind: string }[]>([]);
  const [kind, setKind] = useState("passport");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function load() {
    const data = await api<{ documents: { id: string; filename: string; kind: string }[] }>("/api/applicant/documents");
    setDocs(data.documents);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>مدارک</h1>
          <p className="muted">فایل را بارگذاری کنید تا در پرونده شما ثبت شود.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done} <a href="/me">بازگشت به دوقلو</a></div> : null}
      <div className="card grid">
        <div className="chips">
          {DOC_KINDS.map((item) => (
            <button key={item.id} className={`chip ${kind === item.id ? "on" : ""}`} onClick={() => setKind(item.id)}>{item.label}</button>
          ))}
        </div>
        <label className="btn">
          بارگذاری مدرک
          <input type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const form = new FormData();
            form.set("file", file);
            form.set("kind", kind);
            try {
              await api("/api/applicant/documents", { method: "POST", body: form });
              setDone("مدرک ثبت شد. قدم بعدی را از خانه دوقلو ببینید.");
              await load();
            } catch (err) {
              setError(err instanceof Error ? err.message : "بارگذاری نشد");
            }
          }} />
        </label>
      </div>
      {docs.length === 0 ? <div className="card"><p>هنوز مدرکی بارگذاری نشده است.</p></div> : null}
      {docs.map((doc) => <div key={doc.id} className="card">{doc.filename} · {doc.kind}</div>)}
    </div>
  );
}
