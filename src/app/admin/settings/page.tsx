"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";
import { JalaliDatePicker } from "@/components/ui";

type Settings = {
  company_name: string;
  company_logo: string | null;
  work_hours: Record<string, string>;
  holidays: { date: string; title: string }[];
  numbering: Record<string, string>;
  notify_templates: Record<string, string>;
  audit: { actor: string; summary: string; created_at: string }[];
};

const DAY_FA: Record<string, string> = { sat: "شنبه", sun: "یکشنبه", mon: "دوشنبه", tue: "سه‌شنبه", wed: "چهارشنبه", thu: "پنجشنبه", fri: "جمعه" };
const NUM_FA: Record<string, string> = { lead: "سرنخ", case: "پرونده", invoice: "فاکتور", tracking: "کد رهگیری" };
const NOTE_FA: Record<string, string> = { due: "سررسید", stage: "تغییر مرحله" };

export default function AdminSettingsPage() {
  const [data, setData] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [holiday, setHoliday] = useState({ date: "", title: "" });

  async function load() { setData(await api<Settings>("/api/admin/settings")); }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  if (!data) return <p className="muted">در حال خواندن تنظیمات...</p>;

  return (
    <div className="grid">
      <div className="topbar"><div><h1>تنظیمات سامانه</h1><p className="muted">پروفایل، ساعت کاری، تعطیلات شمسی، شماره‌گذاری و قالب اعلان. کلیدها فقط از کارت Secrets خوانده می‌شوند.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="card grid">
        <label className="field">نام مجموعه<input value={data.company_name} onChange={(e) => setData({ ...data, company_name: e.target.value })} /></label>
        <label className="field">لوگو
          <input type="file" accept="image/*" onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => setData({ ...data, company_logo: String(reader.result ?? "") });
            reader.readAsDataURL(file);
          }} />
        </label>
        {data.company_logo ? <img src={data.company_logo} alt="لوگو" style={{ width: 72, height: 72, objectFit: "contain" }} /> : null}
      </div>
      <div className="card grid">
        <h3>ساعت کاری</h3>
        {Object.entries(data.work_hours).map(([day, value]) => (
          <label key={day} className="field">{DAY_FA[day] ?? day}<input value={value} onChange={(e) => setData({ ...data, work_hours: { ...data.work_hours, [day]: e.target.value } })} /></label>
        ))}
      </div>
      <div className="card grid">
        <h3>تعطیلات شمسی</h3>
        {data.holidays.map((item, index) => <div key={index}>{toFaDigits(item.date)} · {item.title}</div>)}
        <JalaliDatePicker value={holiday.date} onChange={(date) => setHoliday({ ...holiday, date })} />
        <input placeholder="عنوان تعطیلی" value={holiday.title} onChange={(e) => setHoliday({ ...holiday, title: e.target.value })} />
        <button className="btn secondary" onClick={() => setData({ ...data, holidays: [...data.holidays, holiday] })}>افزودن تعطیلی</button>
      </div>
      <div className="card grid">
        <h3>قالب شماره‌گذاری</h3>
        {Object.entries(data.numbering).map(([key, value]) => (
          <label key={key} className="field">{NUM_FA[key] ?? key}<input value={value} onChange={(e) => setData({ ...data, numbering: { ...data.numbering, [key]: e.target.value } })} /></label>
        ))}
      </div>
      <div className="card grid">
        <h3>قالب اعلان</h3>
        {Object.entries(data.notify_templates).map(([key, value]) => (
          <label key={key} className="field">{NOTE_FA[key] ?? key}<textarea value={value} onChange={(e) => setData({ ...data, notify_templates: { ...data.notify_templates, [key]: e.target.value } })} /></label>
        ))}
        <button className="btn" onClick={async () => { await api("/api/admin/settings", { method: "PATCH", body: JSON.stringify(data) }); setNotice("تنظیمات ذخیره شد."); }}>ذخیره تنظیمات</button>
      </div>
      <div className="card">
        <h3>پشتیبان، اتصال‌ها و گزارش تغییرات</h3>
        <p className="muted">پشتیبان و بازیابی و کارت اتصال‌ها در تنظیمات اصلی مانده‌اند. کلید محرمانه در پایگاه داده ذخیره نمی‌شود.</p>
        <div className="action-bar">
          <a className="btn secondary" href="/settings">تنظیمات و اتصال‌ها</a>
          <a className="btn secondary" href="/api/backup">دانلود پشتیبان</a>
          <a className="btn secondary" href="/audit">گزارش تغییرات</a>
        </div>
      </div>
      <div className="card">
        <h3>آخرین تغییرات</h3>
        {data.audit.map((item, index) => <div key={index} className="muted">{item.actor}: {item.summary} · {formatJalali(item.created_at, true)}</div>)}
      </div>
    </div>
  );
}
