"use client";

import { useState } from "react";
import { api } from "@/lib/client";

const PROMPTS = [
  "برای شروع بررسی پرونده چه مدارکی لازم است؟",
  "تفاوت پیگیری عمومی و پرتال متقاضی چیست؟",
  "چطور وقت مشاوره رزرو کنم؟",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<{ role: "user" | "model"; text: string }[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(text: string) {
    const next = [...messages, { role: "user" as const, text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const result = await api<{ text: string }>("/api/assistant", { method: "POST", body: JSON.stringify({ messages: next }) });
      setMessages([...next, { role: "model", text: result.text }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "دستیار پاسخ نداد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 16, maxWidth: 960, margin: "0 auto" }}>
      <div className="topbar">
        <div>
          <h1>دستیار هوشمند میلان ویزا</h1>
          <p className="muted">پیش از ارسال، شماره تلفن، ایمیل، پاسپورت و نشانی پوشانده می‌شود. پاسخ، تصمیم سفارت نیست.</p>
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden", borderRadius: 24 }}>
        <div style={{ padding: 24, display: "grid", gap: 16, maxHeight: 450, overflow: "auto" }}>
          <div style={{ display: "flex", gap: 12, maxWidth: 640 }}>
            <div className="brand-mark" style={{ width: 40, height: 40, fontSize: 12 }}>AI</div>
            <div style={{ background: "var(--bg-soft)", padding: 16, borderRadius: "16px 16px 16px 4px" }}>
              سلام. من دستیار میلان ویزا هستم. سؤال پرونده یا مسیر خدمت را بپرسید. اطلاعات شخصی را در پیام ننویسید.
            </div>
          </div>
          <div className="chips" style={{ paddingRight: 52 }}>
            {PROMPTS.map((text) => (
              <button key={text} className="chip" onClick={() => ask(text)}>{text}</button>
            ))}
          </div>
          {messages.map((message, index) => (
            <div key={index} style={{ display: "flex", justifyContent: message.role === "user" ? "flex-start" : "flex-end" }}>
              <div className={message.role === "user" ? "bubble user" : "bubble"} style={{ maxWidth: "80%" }}>{message.text}</div>
            </div>
          ))}
          {busy ? <p className="muted">در حال پاسخ...</p> : null}
          {error ? <p className="field-error">{error}</p> : null}
        </div>
        <form
          style={{ display: "flex", gap: 10, padding: 16, borderTop: "1px solid var(--line)", alignItems: "center" }}
          onSubmit={(event) => { event.preventDefault(); if (draft.trim()) ask(draft.trim()); }}
        >
          <input className="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="سؤال مهاجرتی خود را بپرسید..." />
          <button className="btn" disabled={busy || !draft.trim()}>ارسال پرسش</button>
        </form>
      </div>
    </div>
  );
}
