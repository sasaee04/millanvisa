"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { PublicShell, Stepper } from "@/components/ui";

export default function PublicBookPage() {
  const [open, setOpen] = useState<{ startsAt: string; endsAt: string }[]>([]);
  const [picked, setPicked] = useState<(typeof open)[number] | null>(null);
  const [sessionType, setSessionType] = useState<"آنلاین" | "حضوری">("آنلاین");
  const [day, setDay] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [portal, setPortal] = useState<string | null>(null);
  async function loadSlots(preferDay = "") {
    const data = await api<{ open: typeof open }>("/api/book");
    setOpen(data.open);
    const daysNow = [...new Set(data.open.map((slot) => formatJalali(slot.startsAt)))];
    setDay((current) => (preferDay && daysNow.includes(preferDay) ? preferDay : daysNow.includes(current) ? current : daysNow[0] ?? ""));
  }
  useEffect(() => {
    setPortal(new URLSearchParams(window.location.search).get("portal"));
    loadSlots().catch((err) => setError(err.message));
  }, []);
  const days = useMemo(() => [...new Set(open.map((slot) => formatJalali(slot.startsAt)))], [open]);
  const slots = open.filter((slot) => !day || formatJalali(slot.startsAt) === day);
  const step = done ? 2 : picked ? 1 : 0;
  return (
    <PublicShell
      kicker="میلان ویزا · رزرو مشاوره"
      title="رزرو وقت مشاوره تخصصی"
      description="تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲. صدور ویزا تضمین نمی‌شود. زمان مناسب را از نوبت‌های آزاد انتخاب کنید."
    >
      <Stepper steps={["انتخاب زمان", "مشخصات تماس", "ثبت نوبت"]} current={step} />
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done}</div> : null}
      <div className="card" style={{ borderRadius: 24 }}>
        <h3 style={{ marginTop: 0 }}>۱. انتخاب نوع جلسه مشاوره</h3>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <button type="button" className={`choice-card ${sessionType === "آنلاین" ? "on" : ""}`} onClick={() => setSessionType("آنلاین")}>
            <strong>مشاوره آنلاین</strong>
            <span className="muted">جلسه از راه دور، پس از تأیید کارشناس</span>
          </button>
          <button type="button" className={`choice-card ${sessionType === "حضوری" ? "on" : ""}`} onClick={() => setSessionType("حضوری")}>
            <strong>مشاوره حضوری در دفتر</strong>
            <span className="muted">مراجعه به دفتر ونک در زمان رزروشده</span>
          </button>
        </div>
      </div>
      <div className="card" style={{ borderRadius: 24 }}>
        <h3 style={{ marginTop: 0 }}>۲. انتخاب روز و ساعت آزاد</h3>
        <div className="chips">
          {days.map((item) => (
            <button key={item} className={`chip ${day === item ? "on" : ""}`} onClick={() => { setDay(item); setPicked(null); }}>{item}</button>
          ))}
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginTop: 12 }}>
          {slots.map((slot) => (
            <button key={slot.startsAt} className={`choice-card ${picked?.startsAt === slot.startsAt ? "on" : ""}`} onClick={() => setPicked(slot)}>
              <strong>{formatJalali(slot.startsAt, true).split(" ").slice(-1)[0]}</strong>
              <span className="muted">{formatJalali(slot.startsAt)}</span>
            </button>
          ))}
        </div>
        {open.length === 0 ? <p className="muted">نوبت آزادی برای نمایش نیست.</p> : null}
      </div>
      <div className="card grid" style={{ borderRadius: 24 }}>
        <label className="field">نام<input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام" /></label>
        <label className="field">تلفن<input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="تلفن" /></label>
        <button className="btn" disabled={!picked || Boolean(done)} onClick={async () => {
          setError("");
          try {
            await api("/api/book", { method: "POST", body: JSON.stringify({ startsAt: picked?.startsAt, endsAt: picked?.endsAt, name, phone, portalToken: portal, sessionType }) });
            setDone("نوبت ثبت شد. یادآوری پس از تأیید کارشناس ارسال می‌شود.");
            setPicked(null);
            setName("");
            setPhone("");
            await loadSlots(day);
          } catch (err) {
            setError(err instanceof Error ? err.message : "رزرو انجام نشد");
          }
        }}>نهایی کردن و رزرو وقت مشاوره</button>
      </div>
    </PublicShell>
  );
}
