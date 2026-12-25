"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { TwinBoard, type TwinView } from "@/components/TwinBoard";
import { AiPanel } from "@/components/AiPanel";
import { IntelligenceCard } from "@/components/IntelligenceCard";
import { api } from "@/lib/client";
import { CASE_SKILLS, COUNTRIES, DOC_KINDS, SERVICES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { Activity, CaseRecord, ChecklistItem, DocumentRow, Lead } from "@/lib/types";

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<CaseRecord | null>(null);
  const [lead, setLead] = useState<Lead | null>(null);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [kind, setKind] = useState("passport");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"case" | "twin">("case");
  const [twin, setTwin] = useState<TwinView | null>(null);

  async function load() {
    const data = await api<{
      case: CaseRecord;
      lead: Lead | null;
      documents: DocumentRow[];
      checklist: ChecklistItem[];
      activities: Activity[];
    }>(`/api/cases/${params.id}`);
    setItem(data.case);
    setLead(data.lead);
    setDocuments(data.documents);
    setChecklist(data.checklist);
    setActivities(data.activities);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [params.id]);

  async function upload(file: File) {
    if (!item) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("caseId", item.id);
      form.set("kind", kind);
      await api("/api/documents", { method: "POST", body: form });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "بارگذاری نشد");
    } finally {
      setBusy(false);
    }
  }

  async function setCheck(id: string, status: string) {
    await api("/api/checklist", { method: "PATCH", body: JSON.stringify({ id, status }) });
    await load();
  }

  async function patchCase(body: Record<string, unknown>) {
    if (!item) return;
    await api(`/api/cases/${item.id}`, { method: "PATCH", body: JSON.stringify(body) });
    await load();
  }

  async function consent(value: boolean) {
    if (!lead) return;
    await api(`/api/leads/${lead.id}`, { method: "PATCH", body: JSON.stringify({ ai_consent: value }) });
    await load();
  }

  if (error) return <div className="banner">{error}</div>;
  if (!item) return <p className="muted">در حال بارگذاری پرونده...</p>;

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>
            {item.title} {item.is_sample ? <span className="sample">نمونه</span> : null}
          </h1>
          <p className="muted">
            {toFaDigits(item.code)} · {labelOf(SERVICES, item.service)} · {labelOf(COUNTRIES, item.country)} · {labelOf(STAGES, item.stage)}
          </p>
        </div>
        {lead ? (
          <Link className="btn secondary" href={`/leads/${lead.id}`}>
            سرنخ {lead.full_name}
          </Link>
        ) : null}
      </div>
      <div className="chips">
        <button className={`chip ${tab === "case" ? "on" : ""}`} onClick={() => setTab("case")}>پرونده</button>
        <button className={`chip ${tab === "twin" ? "on" : ""}`} onClick={async () => {
          setTab("twin");
          const data = await api<{ twin: TwinView }>(`/api/cases/${item.id}/twin?ai=1`);
          setTwin(data.twin);
        }}>دوقلوی دیجیتال</button>
      </div>
      {tab === "twin" ? (twin ? <TwinBoard twin={twin} /> : <p className="muted">در حال خواندن دوقلو...</p>) : null}
      {tab === "case" ? (
      <>
      <div className="card">
        <div className="chips">
          {STAGES.filter((s) => ["contract", "documents", "embassy", "approved", "lost"].includes(s.id)).map((stage) => (
            <button key={stage.id} className={`chip ${item.stage === stage.id ? "on" : ""}`} onClick={() => patchCase({ stage: stage.id })}>
              {stage.label}
            </button>
          ))}
        </div>
        <p className="muted">{item.status_note ?? "یادداشت وضعیت ثبت نشده"}</p>
        <p>وقت سفارت: {formatJalali(item.embassy_at, true)}</p>
        {lead ? (
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={lead.ai_consent} onChange={(e) => consent(e.target.checked)} />
            رضایت آگاهانه متقاضی برای ارسال مدارک به هوش مصنوعی
          </label>
        ) : null}
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>مدارک</h3>
          <div className="chips">
            {DOC_KINDS.map((doc) => (
              <button key={doc.id} className={`chip ${kind === doc.id ? "on" : ""}`} onClick={() => setKind(doc.id)}>
                {doc.label}
              </button>
            ))}
          </div>
          <label className="btn" style={{ marginTop: 12 }}>
            بارگذاری اسکن یا عکس
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
              }}
            />
          </label>
          {busy ? <p className="muted">در حال بارگذاری...</p> : null}
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", marginTop: 12 }}>
            {documents.map((doc) => (
              <a key={doc.id} href={`/api/documents/${doc.id}/file`} target="_blank" rel="noreferrer" className="lead-card">
                {doc.mime.startsWith("image/") ? (
                  <img src={`/api/documents/${doc.id}/file`} alt={doc.filename} style={{ width: "100%", borderRadius: 10 }} />
                ) : (
                  <div>PDF</div>
                )}
                <div style={{ fontSize: 12 }}>{doc.filename}</div>
                {doc.is_sample ? <span className="sample">نمونه</span> : null}
              </a>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>چک‌لیست</h3>
          {checklist.length ? (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <p className="muted" style={{ margin: 0 }}>
                  پیشرفت: {checklist.filter((row) => row.status === "reviewed" || row.status === "received").length} از {checklist.length}
                </p>
                <strong style={{ color: "var(--brand)" }}>
                  {toFaDigits(Math.round((checklist.filter((row) => row.status === "reviewed" || row.status === "received").length / checklist.length) * 100))}٪
                </strong>
              </div>
              <div style={{ background: "var(--bg-soft)", height: 10, borderRadius: 999, overflow: "hidden", marginTop: 8 }}>
                <div style={{ width: `${Math.round((checklist.filter((row) => row.status === "reviewed" || row.status === "received").length / checklist.length) * 100)}%`, height: "100%", background: "var(--brand)" }} />
              </div>
            </div>
          ) : null}
          {checklist.length === 0 ? <p className="muted">هنوز موردی ثبت نشده. از دکمه چک‌لیست مدارک پیش‌نویس بگیرید.</p> : null}
          {checklist.map((row) => (
            <div key={row.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <span>
                {row.person_label} · {row.item_label}
              </span>
              <div className="chips">
                {[
                  ["missing", "ناقص"],
                  ["received", "دریافت"],
                  ["reviewed", "بررسی"],
                  ["issue", "مغایرت"],
                ].map(([id, label]) => (
                  <button key={id} className={`chip ${row.status === id ? "on" : ""}`} onClick={() => setCheck(row.id, id)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      {lead ? <IntelligenceCard leadId={lead.id} /> : null}
      <AiPanel skills={CASE_SKILLS} leadId={lead?.id} caseId={item.id} phone={lead?.phone} consent={lead?.ai_consent} />
      <div className="card">
        <h3>فعالیت‌ها</h3>
        {activities.map((act) => (
          <div key={act.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            {act.summary} <span className="muted">{formatJalali(act.created_at, true)}</span>
          </div>
        ))}
      </div>
      </>
      ) : null}
    </div>
  );
}
