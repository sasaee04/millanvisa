"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalali, toFaDigits } from "@/lib/format";
import { STAGES, labelOf } from "@/lib/catalog";

type Today = {
  tasks: { id: string; title: string; due_at: string | null; lead_id: string | null; lead_name: string | null; assignee_name: string | null }[];
  stale: { id: string; full_name: string; stage: string }[];
  outbox: { id: string; channel: string; body: string; status: string }[];
};

export default function TodayPage() {
  const [data, setData] = useState<Today | null>(null);
  const [error, setError] = useState("");
  async function load() {
    setData(await api<Today>("/api/os?view=today"));
  }
  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);
  async function done(id: string) {
    await api("/api/tasks", { method: "PATCH", body: JSON.stringify({ id, status: "done" }) });
    await load();
  }
  async function confirmSend(id: string) {
    await api("/api/outbox", { method: "POST", body: JSON.stringify({ id, confirm: true }) });
    await load();
  }
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری کار امروز...</p>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>کار امروز من</h1>
          <p className="muted">وظایف سررسیدشده، سرنخ‌های راکد و پیش‌نویس‌هایی که هنوز تأیید نشده‌اند.</p>
        </div>
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>صندوق امروز · {toFaDigits(data.tasks.length)}</h3>
          {data.tasks.map((task) => (
            <div key={task.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <div>
                <strong>{task.title}</strong>
                <div className="muted">{task.lead_name ?? "بدون سرنخ"} · {formatJalali(task.due_at, true)} · {task.assignee_name ?? "—"}</div>
                {task.lead_id ? <Link href={`/leads/${task.lead_id}`}>مشاهده سرنخ</Link> : null}
              </div>
              <button className="btn secondary" onClick={() => done(task.id)}>انجام شد</button>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>سرنخ راکد</h3>
          {data.stale.map((lead) => (
            <div key={lead.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <Link href={`/leads/${lead.id}`}>{lead.full_name}</Link>
              <div className="muted">{labelOf(STAGES, lead.stage)}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>پیش‌نویس‌های منتظر تأیید</h3>
        <p className="muted">هیچ پیامی بدون تأیید کارشناس ارسال نمی‌شود.</p>
        {data.outbox.map((item) => (
          <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
            <div className="muted">{faWord(item.channel)}</div>
            <p>{item.body}</p>
            <button className="btn" onClick={() => confirmSend(item.id)}>تأیید و اقدام</button>
          </div>
        ))}
      </div>
    </div>
  );
}
