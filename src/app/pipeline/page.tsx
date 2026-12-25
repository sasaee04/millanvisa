"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, STAGES, labelOf } from "@/lib/catalog";
import { formatEuro, toFaDigits } from "@/lib/format";
import { leadProbability } from "@/lib/crm_adapt";
import type { Lead } from "@/lib/types";

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<{ id: string; label: string; hint: string }[]>([...STAGES]);
  const [error, setError] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  );

  async function load() {
    const data = await api<{ leads: Lead[] }>("/api/leads");
    setLeads(data.leads);
    const flow = await api<{ stages: { id: string; label: string; hint: string }[] }>("/api/processes");
    if (flow.stages?.length) setStages(flow.stages);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    const onMove = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; stage: string }>).detail;
      if (!detail) return;
      setLeads((prev) => prev.map((l) => (l.id === detail.id ? { ...l, stage: detail.stage } : l)));
      void api(`/api/leads/${detail.id}`, { method: "PATCH", body: JSON.stringify({ stage: detail.stage }) }).catch((err) => {
        setError(err instanceof Error ? err.message : "جابجایی ذخیره نشد");
        void load();
      });
    };
    window.addEventListener("mv-move-lead", onMove);
    return () => window.removeEventListener("mv-move-lead", onMove);
  }, []);

  async function onDragEnd(event: DragEndEvent) {
    const leadId = String(event.active.id);
    const stage = event.over ? String(event.over.id) : "";
    if (!stage || !stages.some((s) => s.id === stage)) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === stage) return;
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage } : l)));
    try {
      await api(`/api/leads/${leadId}`, { method: "PATCH", body: JSON.stringify({ stage }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "جابجایی ذخیره نشد");
      load();
    }
  }

  const consulting = leads.filter((lead) => lead.stage === "consultation" || lead.stage === "qualified").length;
  const contracted = leads.filter((lead) => lead.stage === "contract" || lead.stage === "approved").length;
  const conversion = leads.length ? Math.round((contracted / leads.length) * 100) : 0;

  return (
    <div className="grid" style={{ gap: 24 }}>
      <div className="topbar">
        <div>
          <h1>قیف فروش و مدیریت موکلان</h1>
          <p className="muted">کارت را بکشید و در مرحله بعد رها کنید. عددها از سرنخ‌های همین سامانه است.</p>
        </div>
        <Link className="btn" href="/leads">ثبت یا مشاهده سرنخ</Link>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid kpis">
        <div className="kpi-tile"><span>کل سرنخ‌ها</span><strong>{toFaDigits(leads.length)}</strong></div>
        <div className="kpi-tile"><span>در مشاوره یا ارزیابی</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(consulting)}</strong></div>
        <div className="kpi-tile"><span>قرارداد</span><strong style={{ color: "var(--ok)" }}>{toFaDigits(contracted)}</strong></div>
        <div className="kpi-tile"><span>سهم قرارداد از سرنخ‌ها</span><strong>{toFaDigits(conversion)}٪</strong></div>
      </div>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="kanban">
          {stages.map((stage) => (
            <Column key={stage.id} id={stage.id} title={stage.label} hint={stage.hint} leads={leads.filter((l) => l.stage === stage.id)} stages={stages} />
          ))}
        </div>
      </DndContext>
    </div>
  );
}

function Column({ id, title, hint, leads, stages }: { id: string; title: string; hint: string; leads: Lead[]; stages: { id: string; label: string }[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const total = leads.reduce((sum, lead) => sum + (lead.estimated_value_eur ?? 0), 0);
  const weighted = Math.round(leads.reduce((sum, lead) => sum + ((lead.estimated_value_eur ?? 0) * leadProbability(lead)) / 100, 0));
  return (
    <div ref={setNodeRef} className="column" style={{ outline: isOver ? "2px solid var(--brand)" : undefined }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, borderBottom: "1px solid var(--line)" }}>
        <strong>{title} ({toFaDigits(leads.length)})</strong>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--brand)" }} />
      </div>
      <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
        {hint}
      </div>
      <div className="muted" style={{ fontSize: 12 }}>
        ارزش {formatEuro(total)} · وزنی {formatEuro(weighted)}
      </div>
      {leads.map((lead) => (
        <LeadCard key={lead.id} lead={lead} stages={stages} />
      ))}
    </div>
  );
}

function LeadCard({ lead, stages }: { lead: Lead; stages: { id: string; label: string }[] }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: lead.id });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined;
  return (
    <div ref={setNodeRef} style={style} className="lead-card" {...listeners} {...attributes}>
      <Link href={`/leads/${lead.id}`} onClick={(e) => e.stopPropagation()}>
        <strong>{lead.full_name}</strong>
      </Link>
      <div className="muted" style={{ fontSize: 12 }}>
        {labelOf(SERVICES, lead.service)} · {labelOf(COUNTRIES, lead.country)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 12 }}>
        <span className={`heat-${lead.heat ?? "cold"}`}>{lead.heat === "hot" ? "داغ" : lead.heat === "warm" ? "گرم" : lead.heat === "cold" ? "سرد" : "نامشخص"}</span>
        <span>{lead.score == null ? "—" : toFaDigits(lead.score)}</span>
      </div>
      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
        {lead.estimated_value_eur == null ? "بدون برآورد" : formatEuro(lead.estimated_value_eur)} · احتمال {toFaDigits(leadProbability(lead))}٪
      </div>
      {lead.is_sample ? <span className="sample">نمونه</span> : null}
      <select
        className="search"
        style={{ marginTop: 8 }}
        value={lead.stage}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          const stage = e.target.value;
          window.dispatchEvent(new CustomEvent("mv-move-lead", { detail: { id: lead.id, stage } }));
        }}
      >
        {stages.map((stage) => (
          <option key={stage.id} value={stage.id}>
            {stage.label}
          </option>
        ))}
      </select>
    </div>
  );
}
