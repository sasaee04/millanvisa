"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { PublicShell, Stepper } from "@/components/ui";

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
  const step = done ? 2 : picked ? 1 : 0;
  return (
    <PublicShell
      kicker="میلان ویزا · رزرو مشاوره"
      title="رزرو مشاوره رایگان"
      description="تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲. صدور ویزا تضمین نمی‌شود. زمان مناسب را انتخاب کنید."
    >
      <div className="trust">
        <div className="card"><strong>مشاوره رایگان</strong><div className="muted">بررسی اولیه مسیر و مدارک</div></div>
        <div className="card"><strong>زمان شمسی</strong><div className="muted">نوبت‌ها با تاریخ جلالی نمایش داده می‌شوند</div></div>
        <div className="card"><strong>تأیید کارشناس</strong><div className="muted">یادآوری پس از تأیید ارسال می‌شود</div></div>
      </div>
      <Stepper steps={["انتخاب زمان", "مشخصات تماس", "ثبت نوبت"]} current={step} />
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done}</div> : null}
      <div className="card">
        <h3>زمان‌های آزاد</h3>
        <div className="chips">
          {open.map((slot) => (
            <button key={slot.startsAt} className={`chip ${picked?.startsAt === slot.startsAt ? "on" : ""}`} onClick={() => setPicked(slot)}>
              {formatJalali(slot.startsAt, true)}
            </button>
          ))}
        </div>
        {open.length === 0 ? <p className="muted">نوبت آزادی برای نمایش نیست.</p> : null}
      </div>
      <div className="card grid">
        <label className="field">نام<input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام" /></label>
        <label className="field">تلفن<input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="تلفن" /></label>
        <button className="btn" disabled={!picked} onClick={async () => {
          try {
            await api("/api/book", { method: "POST", body: JSON.stringify({ startsAt: picked?.startsAt, endsAt: picked?.endsAt, name, phone, portalToken: portal }) });
            setDone("نوبت ثبت شد. یادآوری پس از تأیید کارشناس ارسال می‌شود.");
          } catch (err) {
            setError(err instanceof Error ? err.message : "رزرو انجام نشد");
          }
        }}>ثبت نوبت</button>
      </div>
    </PublicShell>
  );
}
