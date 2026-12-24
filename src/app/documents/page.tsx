"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { DOC_KINDS, labelOf } from "@/lib/catalog";
import { formatJalali } from "@/lib/format";
import type { DocumentRow } from "@/lib/types";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ documents: DocumentRow[] }>("/api/documents")
      .then((data) => setDocuments(data.documents))
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div>
      <div className="topbar">
        <div>
          <h1>مدارک</h1>
          <p className="muted">اسکن‌ها در پرونده ذخیره می‌شوند. بررسی تصویری فقط پس از رضایت متقاضی انجام می‌شود.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {documents.map((doc) => (
          <div key={doc.id} className="card">
            {doc.mime.startsWith("image/") ? (
              <img src={`/api/documents/${doc.id}/file`} alt={doc.filename} style={{ width: "100%", borderRadius: 12 }} />
            ) : (
              <div className="muted">PDF</div>
            )}
            <strong>{doc.filename}</strong>
            <div className="muted">
              {labelOf(DOC_KINDS, doc.kind)} · {formatJalali(doc.created_at)}
            </div>
            {doc.case_id ? <Link href={`/cases/${doc.case_id}`}>مشاهده پرونده</Link> : null}
            {doc.is_sample ? <div className="sample">نمونه</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
