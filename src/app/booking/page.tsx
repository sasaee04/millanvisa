"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";

type Booking = {
  slots: { id: string; staff_id: string; staff_name: string; weekday: number | null; start_hm: string; end_hm: string; is_sample: boolean }[];
  appointments: { id: string; client_name: string; staff_name: string; starts_at: string; status: string; no_show: boolean; is_sample: boolean }[];
  open: { staffId: string; staffName: string; startsAt: string; endsAt: string }[];
  staff: { id: string; full_name: string }[];
};

const DAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

export default function BookingPage() {
  const [data, setData] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [staffId, setStaffId] = useState("");
  const [weekday, setWeekday] = useState(6);
  async function load() {
    const next = await api<Booking>("/api/booking");
    setData(next);
    setStaffId((prev) => prev || next.staff[0]?.id || "");
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  const calendar = useMemo(() => {
    const groups = new Map<string, Booking["appointments"]>();
    for (const row of data?.appointments ?? []) {
      const key = formatJalali(row.starts_at);
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.entries()];
  }, [data]);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری تقویم مشاوره...</p>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>رزرو وقت مشاوره تخصصی</h1>
          <p className="muted">نوبت‌ها، تقویم مشاوران، عدم حضور و خروجی تقویم. یادآوری‌ها پیش‌نویس می‌مانند تا کارشناس تأیید کند.</p>
        </div>
        <a className="btn secondary" href="/book">صفحه رزرو متقاضی</a>
      </div>
      <div className="grid kpis">
        <div className="kpi-tile"><span>نوبت باز</span><strong>{toFaDigits(data.appointments.filter((a) => a.status === "booked").length)}</strong></div>
        <div className="kpi-tile"><span>عدم حضور</span><strong style={{ color: "var(--hot)" }}>{toFaDigits(data.appointments.filter((a) => a.no_show || a.status === "no_show").length)}</strong></div>
        <div className="kpi-tile"><span>زمان آزاد</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(data.open.length)}</strong></div>
      </div>
      <div className="card" style={{ borderRadius: 24 }}>
        <h3 style={{ marginTop: 0 }}>زمان‌های آزاد پیش رو</h3>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {data.open.slice(0, 12).map((slot) => (
            <button key={slot.startsAt + slot.staffId} className="choice-card" onClick={async () => {
              await api("/api/booking", { method: "POST", body: JSON.stringify({ staffId: slot.staffId, startsAt: slot.startsAt, endsAt: slot.endsAt, name: "نوبت داخلی", notes: "رزرو کارشناس" }) });
              await load();
            }}>
              <strong>{slot.staffName}</strong>
              <span className="muted">{formatJalali(slot.startsAt, true)}</span>
            </button>
          ))}
        </div>
        {data.open.length === 0 ? <p className="muted">زمان آزادی ثبت نشده است.</p> : null}
      </div>
      <div className="card">
        <h3>تقویم نوبت‌ها</h3>
        {calendar.map(([day, rows]) => (
          <div key={day} style={{ marginBottom: 12 }}>
            <strong>{day}</strong>
            {rows.map((row) => (
              <div key={row.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                {row.client_name} {row.is_sample ? <span className="sample">نمونه</span> : null} · {row.staff_name} · {formatJalali(row.starts_at, true)} · {row.status === "no_show" ? "عدم حضور" : row.status === "booked" ? "رزرو شده" : row.status === "completed" ? "انجام شد" : row.status === "cancelled" ? "لغو" : row.status}
                <div className="action-bar" style={{ marginTop: 6 }}>
                  <a className="btn secondary" href={`/api/booking?ics=${row.id}`}>خروجی تقویم</a>
                  {row.status === "booked" ? (
                    <>
                      <button className="btn secondary" onClick={async () => { await api("/api/booking", { method: "PATCH", body: JSON.stringify({ id: row.id, status: "completed" }) }); await load(); }}>حاضر</button>
                      <button className="btn secondary" onClick={async () => { await api("/api/booking", { method: "PATCH", body: JSON.stringify({ id: row.id, status: "no_show" }) }); await load(); }}>عدم حضور</button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="card">
        <h3>ساعات کاری مشاوران</h3>
        {data.slots.map((slot) => (
          <div key={slot.id}>{slot.staff_name} · {slot.weekday == null ? "تاریخ خاص" : DAYS[slot.weekday]} · {toFaDigits(slot.start_hm)} تا {toFaDigits(slot.end_hm)} {slot.is_sample ? <span className="sample">نمونه</span> : null}</div>
        ))}
        <div className="chips" style={{ marginTop: 12 }}>
          {data.staff.map((person) => (
            <button key={person.id} className={`chip ${staffId === person.id ? "on" : ""}`} onClick={() => setStaffId(person.id)}>{person.full_name}</button>
          ))}
        </div>
        <div className="chips">
          {DAYS.map((label, index) => (
            <button key={label} className={`chip ${weekday === index ? "on" : ""}`} onClick={() => setWeekday(index)}>{label}</button>
          ))}
        </div>
        <button className="btn" onClick={async () => {
          await api("/api/booking", { method: "POST", body: JSON.stringify({ action: "slot", staffId, weekday, start: "10:00", end: "13:00", duration: 45 }) });
          await load();
        }}>افزودن بازه ۱۰ تا ۱۳</button>
      </div>
    </div>
  );
}
