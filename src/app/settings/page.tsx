"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { MODELS } from "@/lib/catalog";
import { ROLES } from "@/lib/roles";

export default function SettingsPage() {
  const [model, setModel] = useState("gemini-flash-lite-latest");
  const [configured, setConfigured] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const [role, setRole] = useState("admin");
  const [realRole, setRealRole] = useState("admin");
  const [integrations, setIntegrations] = useState<{ id: string; label: string; mode: string; note: string; secrets: string[] }[]>([]);

  useEffect(() => {
    api<{ staff: { realRole?: string } }>("/api/me").then((data) => setRealRole(data.staff.realRole ?? "consultant"));
    api<{ model: string; geminiConfigured: boolean; missingMessage: string | null }>("/api/settings").then((data) => {
      setModel(data.model);
      setConfigured(data.geminiConfigured);
      setMessage(data.missingMessage);
    });
    api<{ role: string; integrations: typeof integrations }>("/api/os?view=integrations").then((data) => {
      setRole(data.role);
      setIntegrations(data.integrations);
    });
  }, []);

  async function save(next: string) {
    setModel(next);
    await api("/api/settings", { method: "PATCH", body: JSON.stringify({ model: next }) });
    setSaved("مدل ذخیره شد");
  }

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>تنظیمات</h1>
          <p className="muted">مدل Gemini فقط از سمت سرور صدا زده می‌شود. جست‌وجوی گوگل استفاده نمی‌شود.</p>
        </div>
      </div>
      {message ? <div className="banner">{message}</div> : null}
      <div className="card">
        <p>وضعیت کلید: {configured ? "تنظیم شده" : "تنظیم نشده"}</p>
        <div className="chips">
          {MODELS.map((item) => (
            <button key={item.id} className={`chip ${model === item.id ? "on" : ""}`} onClick={() => save(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        {saved ? <p className="muted">{saved}</p> : null}
      </div>
      {realRole === "admin" ? <div className="card">
        <h3>پیش‌نمایش نقش و دسترسی</h3>
        <p className="muted">ورود همچنان با حساب Grok Bot است. این انتخاب فقط منو و دسترسی همین میز کار را برای آزمایش نقش عوض می‌کند.</p>
        <div className="chips">
          {ROLES.map((item) => (
            <button key={item.id} className={`chip ${role === item.id ? "on" : ""}`} onClick={async () => { await api("/api/settings/role", { method: "PATCH", body: JSON.stringify({ role: item.id }) }); setRole(item.id); window.location.reload(); }}>{item.label}</button>
          ))}
        </div>
      </div> : null}
      {realRole === "admin" ? <div className="card">
        <h3>پشتیبان و بازیابی</h3>
        <p className="muted">خروجی JSON همه داده‌ها. بازیابی فقط برای مدیر سیستم است. پشتیبان روزانه هنگام کار روزانه ساخته می‌شود.</p>
        <div className="action-bar">
          <a className="btn secondary" href="/api/backup">دانلود پشتیبان</a>
          <button className="btn secondary" onClick={async () => { await api("/api/backup", { method: "POST", body: JSON.stringify({ action: "snapshot" }) }); setSaved("پشتیبان روزانه ذخیره شد"); }}>ساخت پشتیبان الان</button>
          <label className="btn secondary">
            بازیابی از فایل
            <input type="file" hidden accept="application/json" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const backup = JSON.parse(await file.text());
              await api("/api/backup", { method: "POST", body: JSON.stringify({ backup }) });
              setSaved("بازیابی انجام شد");
            }} />
          </label>
        </div>
      </div> : null}
      <div className="card">
        <h3>اعلان موبایل</h3>
        <p className="muted">اگر مرورگر پشتیبانی کند، اعلان سرنخ و وظیفه جدید روی دستگاه نصب‌شده می‌آید.</p>
        <button className="btn secondary" onClick={async () => {
          if (!("Notification" in window) || !("serviceWorker" in navigator)) { setSaved("این مرورگر اعلان را پشتیبانی نمی‌کند"); return; }
          const permission = await Notification.requestPermission();
          if (permission !== "granted") { setSaved("مجوز اعلان داده نشد"); return; }
          const { publicKey } = await api<{ publicKey: string }>("/api/push");
          const padding = "=".repeat((4 - (publicKey.length % 4)) % 4);
          const raw = atob((publicKey + padding).replace(/-/g, "+").replace(/_/g, "/"));
          const key = Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
          await api("/api/push", { method: "POST", body: JSON.stringify(sub.toJSON()) });
          setSaved("اعلان فعال شد");
        }}>فعال‌سازی اعلان</button>
      </div>
      <div className="card">
        <h3>اتصال‌ها</h3>
        {integrations.map((item) => (
          <div key={item.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <strong>{item.label}</strong> · {item.mode === "live" ? "زنده" : "نمایشی"}
            <div className="muted">{item.note}</div>
            <div className="muted">کلیدها: {item.secrets.join("، ")}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
