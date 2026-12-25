"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

type Msg = { id: string; channel: string; direction: string; peer: string | null; body: string; status: string; lead_id?: string | null; lead_name?: string; is_sample: boolean; created_at: string; template_name?: string | null };

const CHANNELS = [
  { id: "all", label: "همه" },
  { id: "whatsapp", label: "واتس‌اپ" },
  { id: "telegram", label: "تلگرام" },
  { id: "sms", label: "پیامک" },
  { id: "email", label: "ایمیل" },
];

const STATUS: Record<string, string> = {
  received: "دریافت شد",
  draft: "پیش‌نویس",
  demo_sent: "ارسال نمایشی",
  sent: "ارسال شد",
  failed: "ناموفق",
  ready: "آماده ارسال",
};

const TEMPLATES = [
  { id: "consult_invite", label: "دعوت مشاوره", body: "سلام، مشاوره رایگان حضوری میلان ویزا در دفتر ونک هماهنگ می‌شود. صدور ویزا تضمین نمی‌شود." },
  { id: "consult_reminder", label: "یادآوری نوبت", body: "یادآوری نوبت مشاوره میلان ویزا. در صورت نیاز به جابه‌جایی همین پیام را پاسخ دهید." },
  { id: "docs_request", label: "درخواست مدارک", body: "لطفاً مدارک را از صفحه متقاضی بارگذاری کنید. کارشناس پس از بررسی اطلاع می‌دهد." },
];

export default function InboxPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [phone, setPhone] = useState("09121110001");
  const [text, setText] = useState("");
  const [channel, setChannel] = useState("whatsapp");
  const [filter, setFilter] = useState("all");
  const [template, setTemplate] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ messages: Msg[] }>("/api/inbox");
    setMessages(data.messages);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  const visible = useMemo(() => messages.filter((row) => filter === "all" || row.channel === filter), [messages, filter]);
  const groups = useMemo(() => {
    const map = new Map<string, Msg[]>();
    for (const row of visible) {
      const key = row.lead_name || row.peer || "بدون مخاطب";
      map.set(key, [...(map.get(key) ?? []), row]);
    }
    return [...map.entries()];
  }, [visible]);
  if (error) return <div className="banner">{error}</div>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>صندوق یکپارچه</h1>
          <p className="muted">واتس‌اپ، تلگرام، پیامک و ایمیل در خط زمانی هر مخاطب. ارسال فقط پس از تأیید کارشناس.</p>
        </div>
      </div>
      <div className="chips">
        {CHANNELS.map((item) => (
          <button key={item.id} className={`chip ${filter === item.id ? "on" : ""}`} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>
      <div className="card grid">
        <div className="chips">
          {CHANNELS.filter((item) => item.id !== "all").map((item) => (
            <button key={item.id} className={`chip ${channel === item.id ? "on" : ""}`} onClick={() => setChannel(item.id)}>{item.label}</button>
          ))}
        </div>
        <div className="chips">
          {TEMPLATES.map((item) => (
            <button key={item.id} className={`chip ${template === item.id ? "on" : ""}`} onClick={() => { setTemplate(item.id); setText(item.body); }}>{item.label}</button>
          ))}
        </div>
        <input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="شماره یا نشانی مخاطب" />
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="متن پیام ورودی یا پیش‌نویس پاسخ" />
        <div className="action-bar">
          <button className="btn secondary" onClick={async () => { await api("/api/inbox", { method: "POST", body: JSON.stringify({ action: "simulate_in", phone, body: text, channel }) }); setText(""); await load(); }}>ثبت پیام ورودی نمایشی</button>
          <button className="btn" onClick={async () => { await api("/api/inbox", { method: "POST", body: JSON.stringify({ phone, body: text, channel, template: template || null }) }); setText(""); await load(); }}>ساخت پیش‌نویس پاسخ</button>
        </div>
      </div>
      {groups.map(([name, rows]) => (
        <div key={name} className="card" style={{ borderRadius: 16, padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--line)", background: "var(--bg-soft)" }}>
            <h3 style={{ margin: 0 }}>{name}</h3>
            <div className="muted">گفتگوی ثبت‌شده در صندوق یکپارچه</div>
          </div>
          <div style={{ padding: 20, display: "grid", gap: 12 }}>
            {rows.map((row) => (
              <div key={row.id} style={{ display: "flex", justifyContent: row.direction === "out" ? "flex-start" : "flex-end" }}>
                <div style={{ maxWidth: "80%", padding: 14, borderRadius: 16, background: row.direction === "out" ? "#4f46e5" : "var(--bg-soft)", color: row.direction === "out" ? "#fff" : "inherit" }}>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{CHANNELS.find((item) => item.id === row.channel)?.label ?? row.channel} · {STATUS[row.status] ?? row.status}</div>
                  {row.is_sample ? <span className="sample">نمونه</span> : null}
                  <p style={{ margin: "6px 0" }}>{row.body}</p>
                  <div style={{ fontSize: 11, opacity: 0.75 }}>{formatJalali(row.created_at, true)}</div>
                  {row.direction === "out" && row.status === "draft" ? (
                    <button className="btn secondary" style={{ marginTop: 8 }} onClick={async () => { await api("/api/inbox", { method: "PATCH", body: JSON.stringify({ id: row.id, confirm: true }) }); await load(); }}>تأیید ارسال</button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
