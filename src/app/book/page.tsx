"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

export default function PublicBookPage() {
  const [open, setOpen] = useState<{ staffId: string; staffName: string; startsAt: string; endsAt: string }[]>([]);
  const [office, setOffice] = useState("");
  const [picked, setPicked] = useState<(typeof open)[number] | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [portal, setPortal] = useState<string | null>(null);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("portal");
    setPortal(token);
    api<{ open: typeof open; office: string }>("/api/book").then((data) => { setOpen(data.open); setOffice(data.office); }).catch((err) => setError(err.message));
    if (token) {
      api<{ lead: { full_name: string; phone?: string | null } | null }>(`/api/portal/${token}`).then((data) => {
        if (data.lead?.full_name) setName(data.lead.full_name);
        if (data.lead?.phone) setPhone(data.lead.phone);
      }).catch(() => undefined);
    }
  }, []);
  return (
    <div className="grid" style={{ maxWidth: 720, margin: "24px auto" }}>
      <div className="card">
        <h1>رزرو مشاوره رایگان میلان ویزا</h1>
        <p className="muted">{office}</p>
        <p className="muted">صدور ویزا تضمین نمی‌شود. زمان را انتخاب کنید.</p>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done}</div> : null}
      <div className="chips">
        {open.map((slot) => (
          <button key={slot.startsAt + slot.staffId} className={`chip ${picked?.startsAt === slot.startsAt && picked.staffId === slot.staffId ? "on" : ""}`} onClick={() => setPicked(slot)}>
            {slot.staffName} · {formatJalali(slot.startsAt, true)}
          </button>
        ))}
      </div>
      <div className="card grid">
        <input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام" />
        <input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="تلفن" />
        <button className="btn" disabled={!picked} onClick={async () => {
          try {
            await api("/api/book", { method: "POST", body: JSON.stringify({ ...picked, name, phone, portalToken: portal }) });
            setDone("نوبت ثبت شد. یادآوری پس از تأیید کارشناس ارسال می‌شود.");
          } catch (err) {
            setError(err instanceof Error ? err.message : "رزرو انجام نشد");
          }
        }}>ثبت نوبت</button>
      </div>
    </div>
  );
}
