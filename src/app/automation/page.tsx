"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalali } from "@/lib/format";

type Data = {
  rules: { id: string; name: string; trigger_type: string; enabled: boolean; is_sample: boolean }[];
  logs: { id: string; summary: string; status: string; created_at: string }[];
};

export default function AutomationPage() {
  const [data, setData] = useState<Data | null>(null);
  const [result, setResult] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("lead_silent");
  const [days, setDays] = useState("5");
  async function load() { setData(await api<Data>("/api/os?view=automation")); }
  useEffect(() => { load().catch(() => undefined); }, []);
  if (!data) return <p className="muted">در حال بارگذاری اتوماسیون...</p>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>موتور اتوماسیون</h1>
          <p className="muted">قانون‌ها از محرک، شرط و اقدام ساخته شده‌اند. ارسال پیام فقط پیش‌نویس می‌سازد و منتظر تأیید می‌ماند.</p>
        </div>
        <button className="btn" onClick={async () => { const out = await api<{ results: string[] }>("/api/os", { method: "POST", body: JSON.stringify({ action: "run_automations" }) }); setResult(out.results); await load(); }}>اجرای زمان‌بندی</button>
      </div>
      <div className="card">
        <h3>سازنده قانون</h3>
        <p className="muted">محرک را انتخاب کنید، شرط را بگذارید و اقدام را مشخص کنید. ارسال پیام فقط پیش‌نویس می‌سازد.</p>
        <input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام قانون" />
        <div className="chips" style={{ marginTop: 10 }}>
          {[
            ["lead_created", "سرنخ جدید"],
            ["lead_silent", "سکوت سرنخ"],
            ["missing_docs", "مدرک ناقص"],
            ["invoice_overdue", "فاکتور معوق"],
            ["stage_change", "تغییر مرحله"],
          ].map(([id, label]) => (
            <button key={id} className={`chip ${trigger === id ? "on" : ""}`} onClick={() => setTrigger(id)}>{label}</button>
          ))}
        </div>
        {trigger === "lead_silent" ? <input className="search" style={{ marginTop: 10 }} value={days} onChange={(e) => setDays(e.target.value)} placeholder="تعداد روز سکوت" /> : null}
        <button className="btn" style={{ marginTop: 10 }} onClick={async () => {
          await api("/api/automation", { method: "POST", body: JSON.stringify({ name, trigger_type: trigger, conditions: { days: Number(days) || 5 }, actions: [{ type: "create_followup" }, { type: "draft_followup" }] }) });
          setName("");
          await load();
        }}>ذخیره قانون</button>
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>قانون‌ها</h3>
          {data.rules.map((rule) => (
            <div key={rule.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{rule.name}</strong> {rule.is_sample ? <span className="sample">نمونه</span> : null}
              <div className="muted">محرک: {faWord(rule.trigger_type)} · {rule.enabled ? "فعال" : "خاموش"}</div>
              <button className="btn secondary" onClick={async () => { await api("/api/automation", { method: "POST", body: JSON.stringify({ action: "toggle", id: rule.id }) }); await load(); }}>{rule.enabled ? "خاموش" : "فعال"}</button>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>گزارش اجرا</h3>
          {result.map((line) => <div key={line}>{line}</div>)}
          {data.logs.map((log) => (
            <div key={log.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              {log.summary}
              <div className="muted">{formatJalali(log.created_at, true)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
