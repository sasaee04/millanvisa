"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { PublicShell } from "@/components/ui";

export default function ContactPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [inbox, setInbox] = useState<{ id: string; full_name: string; subject: string | null; message: string; created_at: string }[]>([]);

  useEffect(() => {
    api<{ signedIn: boolean; kind: string }>("/api/auth/session")
      .then((session) => {
        if (!session.signedIn || session.kind !== "staff") throw new Error("staff");
        return api<{ items: typeof inbox }>("/api/site?view=contacts");
      })
      .then((data) => setInbox(data.items))
      .catch(() => setInbox([]));
  }, [done]);

  return (
    <PublicShell kicker="همیشه در کنار شما هستیم" title="ارتباط با دفتر" description="پیام شما در سامانه ثبت می‌شود. صدور ویزا تضمین نمی‌شود.">
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <div className="card" style={{ textAlign: "center", borderRadius: 24 }}>
          <div className="stat-icon" style={{ margin: "0 auto 12px" }}>☎</div>
          <h3 style={{ margin: 0 }}>تماس با دفتر</h3>
          <p className="muted">شماره عمومی در این صفحه منتشر نشده است. پیام بگذارید تا کارشناس پاسخ دهد.</p>
        </div>
        <div className="card" style={{ textAlign: "center", borderRadius: 24 }}>
          <div className="stat-icon" style={{ margin: "0 auto 12px" }}>✉</div>
          <h3 style={{ margin: 0 }}>پیام مستقیم</h3>
          <p className="muted">فرم پایین در سامانه ذخیره می‌شود.</p>
        </div>
        <div className="card" style={{ textAlign: "center", borderRadius: 24 }}>
          <div className="stat-icon" style={{ margin: "0 auto 12px" }}>⌖</div>
          <h3 style={{ margin: 0 }}>مشاوره حضوری</h3>
          <p className="muted">زمان آزاد را از صفحه رزرو انتخاب کنید.</p>
        </div>
      </div>
      <div className="card grid" style={{ maxWidth: 720, margin: "0 auto", width: "100%", borderRadius: 24, boxShadow: "var(--shadow)" }}>
        <h2 style={{ margin: 0 }}>ارسال پیام مستقیم به مدیریت</h2>
        <p className="muted">فرم را پر کنید تا کارشناسان در سامانه آن را ببینند.</p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <label className="field">نام و نام خانوادگی<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
          <label className="field">شماره تماس<input value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        </div>
        <label className="field">موضوع پیام<input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label className="field">متن پیام<textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        <button className="btn" disabled={!fullName.trim() || !message.trim()} onClick={async () => {
          setError("");
          try {
            await api("/api/public/site", { method: "POST", body: JSON.stringify({ kind: "contact", full_name: fullName, phone, subject, message }) });
            setDone("پیام ثبت شد.");
            setMessage("");
          } catch (err) {
            setError(err instanceof Error ? err.message : "ثبت نشد");
          }
        }}>ارسال پیام</button>
        {done ? <p className="muted">{done}</p> : null}
        {error ? <p className="field-error">{error}</p> : null}
      </div>
      {inbox.length ? (
        <div className="card">
          <h3>پیام‌های ثبت‌شده</h3>
          {inbox.map((item) => (
            <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{item.full_name}</strong>
              <div className="muted">{item.subject || "بدون موضوع"}</div>
              <p>{item.message}</p>
            </div>
          ))}
        </div>
      ) : null}
    </PublicShell>
  );
}
