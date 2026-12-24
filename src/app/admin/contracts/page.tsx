"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalali, fromFaDigits, toFaDigits } from "@/lib/format";
import { toGregorian } from "jalaali-js";
import { JalaliDatePicker } from "@/components/ui";

type Due = { id: string; title: string; kind: string; due_at: string; status: string; full_name: string | null; is_sample: boolean; reminder_queued: boolean };

export default function AdminContractsPage() {
  const [radar, setRadar] = useState<Due[]>([]);
  const [dues, setDues] = useState<Due[]>([]);
  const [contracts, setContracts] = useState<{ id: string; code: string; title: string; status: string; is_sample: boolean }[]>([]);
  const [leads, setLeads] = useState<{ id: string; full_name: string }[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ leadId: "", kind: "passport", title: "", dueAt: "" });

  async function load() {
    const data = await api<{ radar: Due[]; dues: Due[]; contracts: typeof contracts; leads: typeof leads }>("/api/admin/dues");
    setRadar(data.radar);
    setDues(data.dues);
    setContracts(data.contracts);
    setLeads(data.leads);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  return (
    <div className="grid">
      <div className="topbar"><div><h1>قراردادها و سررسیدها</h1><p className="muted">رادار ۶۰ روزه تمدید اقامت، انقضای ویزا و پاسپورت. یادآوری فقط وارد صف تأیید می‌شود و خودکار ارسال نمی‌شود.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="card">
        <h3>رادار سررسید</h3>
        <p className="muted">{toFaDigits(radar.length)} مورد در پنجره ۶۰ روز</p>
        {radar.map((item) => <div key={item.id}>{item.title} · {item.full_name} · {formatJalali(item.due_at)} {item.is_sample ? <span className="sample">نمونه</span> : null} {item.reminder_queued ? "· در صف تأیید" : ""}</div>)}
        <button className="btn" onClick={async () => { const result = await api<{ queued: number }>("/api/admin/dues", { method: "POST", body: JSON.stringify({ action: "remind" }) }); setNotice(`${toFaDigits(result.queued)} یادآوری وارد صف تأیید شد.`); await load(); }}>ساخت یادآوری در صف تأیید</button>
      </div>
      <div className="card grid">
        <h3>ثبت سررسید</h3>
        <select value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })}>
          <option value="">مخاطب</option>
          {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.full_name}</option>)}
        </select>
        <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="passport">انقضای پاسپورت</option>
          <option value="visa">انقضای ویزا</option>
          <option value="residency">تمدید اقامت</option>
        </select>
        <input placeholder="عنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <JalaliDatePicker value={form.dueAt} onChange={(dueAt) => setForm({ ...form, dueAt })} placeholder="۱۴۰۵/۱۱/۱۵" />
        <button className="btn secondary" onClick={async () => {
          const parts = fromFaDigits(form.dueAt).split(/[/-]/).map(Number);
          if (parts.length !== 3 || parts.some((item) => !item)) { setError("تاریخ سررسید را شمسی وارد کنید، مثل ۱۴۰۵/۱۱/۱۵"); return; }
          const g = toGregorian(parts[0], parts[1], parts[2]);
          const dueAt = `${g.gy}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
          await api("/api/admin/dues", { method: "POST", body: JSON.stringify({ ...form, dueAt }) });
          setForm({ leadId: "", kind: "passport", title: "", dueAt: "" });
          await load();
        }}>ثبت</button>
      </div>
      <div className="card">
        <h3>قراردادها</h3>
        {contracts.map((item) => <div key={item.id}>{item.code} · {item.title} · {faWord(item.status)} {item.is_sample ? <span className="sample">نمونه</span> : null}</div>)}
      </div>
      <div className="card">
        <h3>همه سررسیدها</h3>
        {dues.map((item) => <div key={item.id}>{item.title} · {formatJalali(item.due_at)}</div>)}
      </div>
    </div>
  );
}
