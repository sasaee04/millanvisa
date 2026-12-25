"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

type Ticket = { id: string; subject: string; body: string; status: string; created_by: string | null; created_at: string };

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ id: string; author_name: string | null; body: string }[]>([]);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ tickets: Ticket[] }>("/api/site?view=tickets");
    setTickets(data.tickets);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  return (
    <div>
      <PageHeader title="تیکت‌های پشتیبانی" description="تیکت تازه همین‌جا ثبت می‌شود و در سامانه می‌ماند." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <strong>تیکت جدید</strong>
        <input className="search" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع" />
        <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="شرح" />
        <button className="btn" disabled={!subject.trim() || !body.trim()} onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "ticket", subject, body }) });
          setSubject("");
          setBody("");
          await load();
        }}>ثبت تیکت</button>
      </div>
      {tickets.length === 0 ? <EmptyState title="تیکتی ثبت نشده" /> : null}
      {tickets.map((ticket) => (
        <div key={ticket.id} className="card" style={{ marginTop: 12 }}>
          <button className="btn secondary" onClick={async () => {
            setOpen(ticket.id);
            const data = await api<{ messages: typeof messages }>(`/api/site?view=ticket&id=${ticket.id}`);
            setMessages(data.messages);
          }}>{ticket.subject}</button>
          <p>{ticket.body}</p>
          <div className="muted">{ticket.status} · {formatJalali(ticket.created_at, true)}</div>
          {open === ticket.id ? (
            <div className="grid" style={{ marginTop: 8 }}>
              {messages.map((message) => <div key={message.id}><strong>{message.author_name}</strong><p>{message.body}</p></div>)}
              <textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} />
              <button className="btn" disabled={!reply.trim()} onClick={async () => {
                await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "ticket-reply", ticket_id: ticket.id, body: reply }) });
                setReply("");
                const data = await api<{ messages: typeof messages }>(`/api/site?view=ticket&id=${ticket.id}`);
                setMessages(data.messages);
              }}>ارسال پاسخ</button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
