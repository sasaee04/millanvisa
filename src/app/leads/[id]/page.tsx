"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AiPanel } from "@/components/AiPanel";
import { IntelligenceCard } from "@/components/IntelligenceCard";
import { api } from "@/lib/client";
import { COUNTRIES, HEATS, LEAD_SKILLS, OWNERS, SERVICES, SOURCES, STAGES, countriesForService, labelOf } from "@/lib/catalog";
import { faWord, formatJalali, localizeStageWords, toFaDigits, waLink } from "@/lib/format";
import type { Activity, CaseRecord, Lead } from "@/lib/types";

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [relatedCase, setRelatedCase] = useState<CaseRecord | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [channel, setChannel] = useState("call");
  const [staff, setStaff] = useState<{ id: string; full_name: string }[]>([]);
  const [inbox, setInbox] = useState<{ id: string; channel: string; direction: string; body: string; created_at: string }[]>([]);

  async function load() {
    const data = await api<{ lead: Lead; activities: Activity[]; relatedCase: CaseRecord | null }>(`/api/leads/${params.id}`);
    setLead(data.lead);
    setActivities(data.activities);
    setRelatedCase(data.relatedCase);
    const crm = await api<{ staff: { id: string; full_name: string }[] }>("/api/os?view=crm");
    setStaff(crm.staff);
    const box = await api<{ messages: { id: string; channel: string; direction: string; body: string; created_at: string }[] }>(`/api/inbox?leadId=${params.id}`).catch(() => ({ messages: [] }));
    setInbox(box.messages);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [params.id]);

  async function patch(body: Record<string, unknown>) {
    if (!lead) return;
    setSaving(true);
    try {
      const data = await api<{ lead: Lead }>(`/api/leads/${lead.id}`, { method: "PATCH", body: JSON.stringify(body) });
      setLead(data.lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره نشد");
    } finally {
      setSaving(false);
    }
  }

  if (error) return <div className="banner">{error}</div>;
  if (!lead) return <p className="muted">در حال بارگذاری سرنخ...</p>;
  const wa = waLink(lead.phone);

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>
            {lead.full_name} {lead.is_sample ? <span className="sample">نمونه</span> : null}
          </h1>
          <p className="muted">
            {toFaDigits(lead.code)} · {labelOf(STAGES, lead.stage)} · چرخه {lead.lifecycle_stage === "customer" ? "مشتری" : lead.lifecycle_stage === "applicant" ? "متقاضی" : "سرنخ"} · ثبت {formatJalali(lead.created_at, true)}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {wa ? (
            <a className="btn" href={wa} target="_blank" rel="noreferrer">
              واتس‌اپ
            </a>
          ) : null}
          {relatedCase ? (
            <Link className="btn secondary" href={`/cases/${relatedCase.id}`}>
              پرونده {toFaDigits(relatedCase.code)}
            </Link>
          ) : null}
          {lead.lifecycle_stage !== "customer" ? (
            <button className="btn secondary" onClick={async () => {
              const result = await api<{ case?: { id: string } | null }>(`/api/leads/${lead.id}/convert`, { method: "POST", body: JSON.stringify({}) });
              await load();
              if (result.case?.id) window.location.href = `/cases/${result.case.id}`;
            }}>
              {lead.lifecycle_stage === "applicant" ? "تبدیل به مشتری" : "تبدیل به متقاضی"}
            </button>
          ) : null}
        </div>
      </div>
      <div className="card">
        <div className="chips">
          {STAGES.map((stage) => (
            <button key={stage.id} className={`chip ${lead.stage === stage.id ? "on" : ""}`} onClick={() => patch({ stage: stage.id })}>
              {stage.label}
            </button>
          ))}
        </div>
      </div>
      <IntelligenceCard leadId={lead.id} refreshKey={`${lead.lifecycle_stage ?? ""}-${lead.updated_at}`} />
      <div className="grid charts">
        <div className="card grid">
          <label className="field">
            نام
            <input defaultValue={lead.full_name} onBlur={(e) => patch({ full_name: e.target.value })} />
          </label>
          <label className="field">
            تلفن
            <input defaultValue={lead.phone ?? ""} onBlur={(e) => patch({ phone: e.target.value })} />
          </label>
          <div>
            <div className="muted">منبع</div>
            <div className="chips">
              {SOURCES.map((item) => (
                <button key={item.id} className={`chip ${lead.source === item.id ? "on" : ""}`} onClick={() => patch({ source: item.id })}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="muted">خدمت</div>
            <div className="chips">
              {SERVICES.map((item) => (
                <button
                  key={item.id}
                  className={`chip ${lead.service === item.id ? "on" : ""}`}
                  onClick={() => patch({ service: item.id, country: item.countries[0] })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="muted">کشور</div>
            <div className="chips">
              {countriesForService(lead.service).map((item) => (
                <button key={item.id} className={`chip ${lead.country === item.id ? "on" : ""}`} onClick={() => patch({ country: item.id })}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="muted">دسته</div>
            <div className="chips">
              {HEATS.map((item) => (
                <button key={item.id} className={`chip ${lead.heat === item.id ? "on" : ""}`} onClick={() => patch({ heat: item.id })}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            شغل
            <input defaultValue={lead.occupation ?? ""} onBlur={(e) => patch({ occupation: e.target.value })} />
          </label>
          <label className="field">
            درآمد / بودجه
            <input defaultValue={lead.income_note ?? ""} onBlur={(e) => patch({ income_note: e.target.value })} />
          </label>
          <label className="field">
            خانواده
            <input defaultValue={lead.family_notes ?? ""} onBlur={(e) => patch({ family_notes: e.target.value })} />
          </label>
          <label className="field">
            یادداشت
            <textarea defaultValue={lead.notes ?? ""} onBlur={(e) => patch({ notes: e.target.value })} />
          </label>
          <div>
            <div className="muted">مسئول</div>
            <div className="chips">
              {OWNERS.map((owner) => (
                <button key={owner} className={`chip ${lead.owner_name === owner ? "on" : ""}`} onClick={() => patch({ owner_name: owner })}>
                  {owner}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="muted">تخصیص کارشناس</div>
            <div className="chips">
              {staff.map((person) => (
                <button key={person.id} className={`chip ${lead.assignee_id === person.id ? "on" : ""}`} onClick={() => patch({ assignee_id: person.id, owner_name: person.full_name })}>
                  {person.full_name}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            برچسب‌ها
            <input defaultValue={lead.tags ?? ""} onBlur={(e) => patch({ tags: e.target.value })} />
          </label>
          <p className="muted">منبع UTM: {lead.utm_source ?? "—"} / {lead.utm_campaign ?? "—"} · SLA: {formatJalali(lead.sla_due_at, true)}</p>
          <button className="btn secondary" onClick={async () => { await api("/api/finance", { method: "POST", body: JSON.stringify({ action: "quote_from_lead", leadId: lead.id }) }); setError(""); }}>ساخت پیشنهاد از لیست قیمت</button>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={lead.ai_consent} onChange={(e) => patch({ ai_consent: e.target.checked })} />
            رضایت آگاهانه متقاضی برای ارسال اطلاعات و مدارک به هوش مصنوعی ثبت شد
          </label>
          {saving ? <span className="muted">در حال ذخیره...</span> : null}
        </div>
        <AiPanel skills={LEAD_SKILLS} leadId={lead.id} phone={lead.phone} consent={lead.ai_consent} />
      </div>
      <div className="card">
        <h3>خط زمان فعالیت</h3>
        <div className="chips">
          {[["call", "تماس"], ["whatsapp", "واتس‌اپ"], ["sms", "پیامک"], ["email", "ایمیل"], ["note", "یادداشت"]].map(([id, label]) => (
            <button key={id} className={`chip ${channel === id ? "on" : ""}`} onClick={() => setChannel(id)}>{label}</button>
          ))}
        </div>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="شرح تماس، پیام یا یادداشت" />
        <button className="btn" style={{ marginTop: 8 }} onClick={async () => {
          if (!note.trim()) return;
          await api("/api/crm", { method: "POST", body: JSON.stringify({ action: "activity", leadId: lead.id, channel, summary: note, draft: channel !== "call" && channel !== "note", recipient: lead.phone }) });
          setNote("");
          await load();
        }}>ثبت در خط زمان</button>
        {activities.map((item) => (
          <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="muted">{faWord(item.channel ?? item.kind)} · </span>
            {localizeStageWords(item.summary)} <span className="muted">{formatJalali(item.created_at, true)}</span>
          </div>
        ))}
        <h3>صندوق پیام این مخاطب</h3>
        {inbox.length ? inbox.map((item) => (
          <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="muted">{item.channel} · {item.direction === "in" ? "ورودی" : "خروجی"} · </span>
            {item.body} <span className="muted">{formatJalali(item.created_at, true)}</span>
          </div>
        )) : <p className="muted">پیامی در صندوق این سرنخ نیست.</p>}
      </div>
    </div>
  );
}
