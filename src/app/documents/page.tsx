"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { DOC_KINDS, labelOf } from "@/lib/catalog";
import { formatJalali } from "@/lib/format";
import type { CaseRecord, DocumentRow } from "@/lib/types";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [caseId, setCaseId] = useState("");
  const [kind, setKind] = useState("passport");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api<{ documents: DocumentRow[] }>("/api/documents");
    setDocuments(data.documents);
    const caseData = await api<{ cases: CaseRecord[] }>("/api/cases").catch(() => ({ cases: [] as CaseRecord[] }));
    setCases(caseData.cases);
    setCaseId((prev) => prev || caseData.cases[0]?.id || "");
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function upload(file: File) {
    if (!caseId) {
      setError("ابتدا پرونده را انتخاب کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("caseId", caseId);
      form.set("kind", kind);
      await api("/api/documents", { method: "POST", body: form });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "بارگذاری نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 24 }}>
      <div className="topbar">
        <div>
          <h1>بارگذاری و مدیریت مدارک</h1>
          <p className="muted">اسکن‌ها در پرونده ذخیره می‌شوند. بررسی تصویری فقط پس از رضایت متقاضی انجام می‌شود.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <label
        className="dropzone"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files?.[0];
          if (file) void upload(file);
        }}
      >
        <div className="stat-icon" style={{ margin: "0 auto 12px", width: 64, height: 64, fontSize: 24 }}>📁</div>
        <h3 style={{ margin: "0 0 6px" }}>فایل را اینجا رها کنید</h3>
        <p className="muted">یا برای انتخاب فایل کلیک کنید. PDF و تصویر پذیرفته می‌شود.</p>
        <div className="chips" style={{ justifyContent: "center", margin: "12px 0" }}>
          {DOC_KINDS.map((item) => (
            <button key={item.id} type="button" className={`chip ${kind === item.id ? "on" : ""}`} onClick={() => setKind(item.id)}>{item.label}</button>
          ))}
        </div>
        <select className="search" style={{ maxWidth: 320, margin: "0 auto 12px" }} value={caseId} onChange={(e) => setCaseId(e.target.value)}>
          <option value="">انتخاب پرونده</option>
          {cases.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <span className="btn">{busy ? "در حال بارگذاری..." : "انتخاب فایل از سیستم"}</span>
        <input
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </label>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>بایگانی بر اساس پرونده</h3>
        {documents.length === 0 ? <p className="muted">مدرکی برای بایگانی نیست.</p> : null}
        {[...new Set(documents.map((doc) => doc.case_id || "بدون پرونده"))].map((groupId) => (
          <div key={groupId} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <strong>{groupId === "بدون پرونده" ? "بدون پرونده" : cases.find((item) => item.id === groupId)?.title ?? "پرونده"}</strong>
            <div className="muted">{documents.filter((doc) => (doc.case_id || "بدون پرونده") === groupId).length} فایل</div>
            {groupId !== "بدون پرونده" ? <Link href={`/cases/${groupId}`}>مشاهده پرونده</Link> : null}
          </div>
        ))}
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: 16 }}>وضعیت مدارک بارگذاری‌شده</h2>
        <div className="grid">
          {documents.map((doc) => (
            <div key={doc.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 14, borderRadius: 12, background: "var(--bg-soft)", border: "1px solid var(--line)", flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {doc.mime.startsWith("image/") ? (
                  <img src={`/api/documents/${doc.id}/file`} alt="" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 12 }} />
                ) : (
                  <div className="stat-icon">PDF</div>
                )}
                <div>
                  <strong>{doc.filename}</strong>
                  <div className="muted">{labelOf(DOC_KINDS, doc.kind)} · {formatJalali(doc.created_at)}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {doc.is_sample ? <span className="sample">نمونه</span> : null}
                <a href={`/api/documents/${doc.id}/file`} target="_blank" rel="noreferrer">مشاهده</a>
                {doc.case_id ? <Link href={`/cases/${doc.case_id}`}>پرونده</Link> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
