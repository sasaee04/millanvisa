"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

export default function PublicBookPage() {
  const [open, setOpen] = useState<{ startsAt: string; endsAt: string }[]>([]);
  const [picked, setPicked] = useState<(typeof open)[number] | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [portal, setPortal] = useState<string | null>(null);
  useEffect(() => {
    setPortal(new URLSearchParams(window.location.search).get("portal"));
    api<{ open: typeof open }>("/api/book").then((data) => setOpen(data.open)).catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid" style={{ maxWidth: 720, margin: "24px auto" }}>
      <div className="card">
        <h1>رزرو مشاوره رایگان میلان ویزا</h1>
        <p className="muted">تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲</p>
        <p className="muted">صدور ویزا تضمین نمی‌شود. زمان را انتخاب کنید.</p>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done}</div> : null}
      <div className="chips">
        {open.map((slot) => (
          <button key={slot.startsAt} className={`chip ${picked?.startsAt === slot.startsAt ? "on" : ""}`} onClick={() => setPicked(slot)}>
            {formatJalali(slot.startsAt, true)}
          </button>
        ))}
      </div>
      <div className="card grid">
        <input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام" />
        <input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="تلفن" />
        <button className="btn" disabled={!picked} onClick={async () => {
          try {
            await api("/api/book", { method: "POST", body: JSON.stringify({ startsAt: picked?.startsAt, endsAt: picked?.endsAt, name, phone, portalToken: portal }) });
            setDone("نوبت ثبت شد. یادآوری پس از تأیید کارشناس ارسال می‌شود.");
          } catch (err) {
            setError(err instanceof Error ? err.message : "رزرو انجام نشد");
          }
        }}>ثبت نوبت</button>
      </div>
    </div>
  );
}
