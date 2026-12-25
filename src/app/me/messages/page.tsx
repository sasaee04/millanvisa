"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

export default function ApplicantMessagesPage() {
  const [tickets, setTickets] = useState<{ id: string; subject: string; body: string; status: string; created_at: string }[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function load() {
    const data = await api<{ tickets: typeof tickets }>("/api/applicant/messages");
    setTickets(data.tickets);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/applicant/messages", { method: "POST", body: JSON.stringify({ subject, body }) });
      setSubject("");
      setBody("");
      setDone("پیام ثبت شد. کارشناس از صف تیکت پاسخ می‌دهد.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    }
  }

  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>پیام‌ها و تیکت</h1>
          <p className="muted">سؤال خود را برای دفتر بفرستید. پاسخ در همین فهرست می‌ماند.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done} <a href="/me">بازگشت به خانه</a></div> : null}
      <form className="card grid" onSubmit={submit}>
        <label className="field">موضوع<input value={subject} onChange={(e) => setSubject(e.target.value)} required /></label>
        <label className="field">متن<textarea value={body} onChange={(e) => setBody(e.target.value)} required /></label>
        <button className="btn">ارسال پیام</button>
      </form>
      {tickets.length === 0 ? <div className="card"><p>پیامی ثبت نشده است.</p></div> : null}
      {tickets.map((ticket) => (
        <div key={ticket.id} className="card">
          <strong>{ticket.subject}</strong>
          <p>{ticket.body}</p>
          <div className="muted">{ticket.status} · {formatJalali(ticket.created_at, true)}</div>
        </div>
      ))}
    </div>
  );
}
