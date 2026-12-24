"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

const BpmnModeler = dynamic(() => import("@/components/BpmnModeler").then((mod) => mod.BpmnModeler), {
  ssr: false,
  loading: () => <div className="muted">در حال بارگذاری مدل‌ساز BPMN…</div>,
});

type Stage = { id: string; label: string; hint: string; role: string; slaHours: number; docs: string[]; formKey: string | null; approval: boolean; automation: string; href: string };
type ProcessRow = { id: string; name: string; process_key: string; published_version: number | null; draft_version: number; is_default: boolean; is_sample: boolean };

export default function AdminProcessesPage() {
  const [processes, setProcesses] = useState<ProcessRow[]>([]);
  const [selected, setSelected] = useState("");
  const [stages, setStages] = useState<Stage[]>([]);
  const [transitions, setTransitions] = useState<{ from: string; to: string }[]>([]);
  const [xml, setXml] = useState("");
  const [roles, setRoles] = useState<{ id: string; label: string }[]>([]);
  const [forms, setForms] = useState<{ form_key: string; title: string }[]>([]);
  const [catalog, setCatalog] = useState<{ id: string; name: string; process_def_id: string | null }[]>([]);
  const [tab, setTab] = useState<"steps" | "bpmn">("steps");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [key, setKey] = useState("");

  async function load(id?: string) {
    const list = await api<{ processes: ProcessRow[]; catalog: typeof catalog; roles: typeof roles; forms: typeof forms }>(`/api/admin/processes${id ? `?id=${id}` : ""}`);
    setProcesses(list.processes);
    setCatalog(list.catalog);
    setRoles(list.roles);
    setForms(list.forms);
    const current = id || selected || list.processes[0]?.id || "";
    if (!current) return;
    setSelected(current);
    const detail = await api<{ draft: { stages: Stage[]; transitions: { from: string; to: string }[]; bpmn_xml: string } | null }>(`/api/admin/processes?id=${current}`);
    setStages(detail.draft?.stages ?? []);
    setTransitions(detail.draft?.transitions ?? []);
    setXml(detail.draft?.bpmn_xml ?? "");
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  function updateStage(index: number, patch: Partial<Stage>) {
    setStages((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  return (
    <div className="grid">
      <div className="topbar"><div><h1>تعریف فرایند</h1><p className="muted">پیش‌نویس را ذخیره کنید و پس از انتشار، کانبان و نقشه فرایند همان نسخه را نشان می‌دهند.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="card grid">
        <div className="action-bar">
          <select value={selected} onChange={(e) => load(e.target.value).catch((err) => setError(err.message))}>
            {processes.map((item) => <option key={item.id} value={item.id}>{item.name} · پیش‌نویس {item.draft_version} · منتشر {item.published_version ?? "—"}</option>)}
          </select>
          <button className={`chip ${tab === "steps" ? "on" : ""}`} onClick={() => setTab("steps")}>سازنده مرحله‌ای</button>
          <button className={`chip ${tab === "bpmn" ? "on" : ""}`} onClick={() => setTab("bpmn")}>مدل‌ساز BPMN</button>
        </div>
        <div className="action-bar">
          <input placeholder="نام فرایند جدید" value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="کلید لاتین" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="btn secondary" onClick={async () => { const created = await api<{ id: string }>("/api/admin/processes", { method: "POST", body: JSON.stringify({ name, process_key: key }) }); await load(created.id); }}>فرایند جدید</button>
        </div>
      </div>
      {tab === "bpmn" ? <div className="card"><BpmnModeler xml={xml} onChange={setXml} /></div> : null}
      {tab === "steps" ? <div className="card grid">
        {stages.map((stage, index) => (
          <div key={`${stage.id}-${index}`} className="card grid">
            <div className="action-bar">
              <input value={stage.label} onChange={(e) => updateStage(index, { label: e.target.value })} />
              <label className="field">کلید مرحله<input value={stage.id} onChange={(e) => updateStage(index, { id: e.target.value })} /></label>
              <label className="field">نقش مسئول
                <select value={stage.role} onChange={(e) => updateStage(index, { role: e.target.value })}>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
                </select>
              </label>
              <label className="field">SLA ساعت<input type="number" value={stage.slaHours} onChange={(e) => updateStage(index, { slaHours: Number(e.target.value) || 0 })} /></label>
              <label><input type="checkbox" checked={stage.approval} onChange={(e) => updateStage(index, { approval: e.target.checked })} /> تأیید</label>
            </div>
            <label className="field">مدارک لازم<input placeholder="مدارک لازم با ویرگول" value={stage.docs.join("، ")} onChange={(e) => updateStage(index, { docs: e.target.value.split(/[،,]/).map((item) => item.trim()).filter(Boolean) })} /></label>
            <label className="field">فرم مرحله
              <select value={stage.formKey ?? ""} onChange={(e) => updateStage(index, { formKey: e.target.value || null })}>
                <option value="">بدون فرم</option>
                {forms.map((form) => <option key={form.form_key} value={form.form_key}>{form.title}</option>)}
              </select>
            </label>
            <label className="field">اتوماسیون مرحله<input placeholder="مثلاً پیش‌نویس پیام پس از ورود به مرحله" value={stage.automation} onChange={(e) => updateStage(index, { automation: e.target.value })} /></label>
            <button className="btn secondary" onClick={() => setStages((rows) => rows.filter((_, i) => i !== index))}>حذف مرحله</button>
          </div>
        ))}
        <button className="btn secondary" onClick={() => setStages((rows) => [...rows, { id: `stage_${rows.length + 1}`, label: "مرحله جدید", hint: "", role: "consultant", slaHours: 24, docs: [], formKey: null, approval: false, automation: "", href: "/pipeline" }])}>افزودن مرحله</button>
        <h3>انتقال بین مراحل</h3>
        {transitions.map((item, index) => (
          <div key={`${item.from}-${item.to}-${index}`} className="action-bar">
            <select value={item.from} onChange={(e) => setTransitions((rows) => rows.map((row, i) => i === index ? { ...row, from: e.target.value } : row))}>
              {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
            </select>
            <span>به</span>
            <select value={item.to} onChange={(e) => setTransitions((rows) => rows.map((row, i) => i === index ? { ...row, to: e.target.value } : row))}>
              {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
            </select>
            <button className="btn secondary" onClick={() => setTransitions((rows) => rows.filter((_, i) => i !== index))}>حذف انتقال</button>
          </div>
        ))}
        <button className="btn secondary" onClick={() => setTransitions((rows) => [...rows, { from: stages[0]?.id ?? "", to: stages[1]?.id ?? stages[0]?.id ?? "" }])}>افزودن انتقال</button>
      </div> : null}
      <div className="action-bar">
        <button className="btn secondary" onClick={async () => { await api("/api/admin/processes", { method: "PUT", body: JSON.stringify({ id: selected, stages, transitions, bpmn_xml: xml }) }); setNotice("پیش‌نویس ذخیره شد."); await load(selected); }}>ذخیره پیش‌نویس</button>
        <button className="btn" onClick={async () => { await api("/api/admin/processes", { method: "PUT", body: JSON.stringify({ id: selected, stages, transitions, bpmn_xml: xml, publish: true }) }); setNotice("فرایند منتشر شد و کانبان از همین نسخه پیروی می‌کند."); await load(selected); }}>انتشار</button>
      </div>
      <div className="card grid">
        <h3>تخصیص فرایند به خدمت</h3>
        {catalog.map((item) => (
          <label key={item.id} className="field">{item.name}
            <select value={item.process_def_id ?? ""} onChange={async (e) => {
              await api("/api/admin/processes", { method: "PUT", body: JSON.stringify({ assign: [{ catalog_id: item.id, process_id: e.target.value || null }] }) });
              await load(selected);
            }}>
              <option value="">فرایند پیش‌فرض</option>
              {processes.filter((process) => process.published_version).map((process) => <option key={process.id} value={process.id}>{process.name}</option>)}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}
