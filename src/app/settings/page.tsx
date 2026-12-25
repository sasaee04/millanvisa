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
  const [people, setPeople] = useState<{ id: string; full_name: string; email: string | null; role: string; is_sample: boolean; owner?: boolean }[]>([]);
  const [bpms, setBpms] = useState<{ mode: string; baseUrl: string | null; tokenConfigured: boolean; note: string; secrets: string[]; mappings: { service: string; process_key: string; bpmn_process_key: string }[] } | null>(null);
  const [bpmsUrl, setBpmsUrl] = useState("");
  const [profile, setProfile] = useState<{ name?: string; email?: string; roleLabel?: string; owner?: boolean } | null>(null);
  const [ownerPassword, setOwnerPassword] = useState("");

  useEffect(() => {
    api<{ staff: { realRole?: string; name?: string; email?: string; roleLabel?: string } }>("/api/me").then((data) => {
      setRealRole(data.staff.realRole ?? "viewer");
      setProfile(data.staff);
    });
    api<{ model: string; geminiConfigured: boolean; missingMessage: string | null }>("/api/settings").then((data) => {
      setModel(data.model);
      setConfigured(data.geminiConfigured);
      setMessage(data.missingMessage);
    });
    api<{ role: string; integrations: typeof integrations }>("/api/os?view=integrations").then((data) => {
      setRole(data.role);
      setIntegrations(data.integrations);
    });
    api<{ staff: typeof people }>("/api/settings/staff").then((data) => setPeople(data.staff)).catch(() => setPeople([]));
    api<NonNullable<typeof bpms>>("/api/settings/bpms").then((data) => { setBpms(data); setBpmsUrl(data.baseUrl ?? ""); }).catch(() => setBpms(null));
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
      <div className="card" style={{ borderRadius: 24 }}>
        <h3 style={{ marginTop: 0, paddingBottom: 12, borderBottom: "1px solid var(--line)" }}>حساب کاربری</h3>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <label className="field">نام کامل<input value={profile?.name ?? ""} readOnly /></label>
          <label className="field">ایمیل<input value={profile?.email ?? ""} readOnly /></label>
          <label className="field">نقش<input value={profile?.roleLabel ?? ""} readOnly /></label>
        </div>
        <p className="muted">ورود برنامه با ایمیل یا موبایل و رمز عبور است. مالک می‌تواند بدون رمز هم از هویت میزبان وارد شود.</p>
        {profile?.owner ? (
          <div className="grid">
            <label className="field">رمز ورود برنامه<input type="password" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} /></label>
            <button className="btn" onClick={async () => {
              await api("/api/auth/password", { method: "POST", body: JSON.stringify({ password: ownerPassword }) });
              setSaved("رمز مالک ذخیره شد");
              setOwnerPassword("");
            }}>ذخیره رمز مالک</button>
          </div>
        ) : null}
        <button className="btn secondary" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); window.location.href = "/login"; }}>خروج</button>
      </div>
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
        <h3>نقش کاربران</h3>
        <p className="muted">کاربر تازه‌وارد فقط مشاهده دارد تا مدیر نقش بدهد. نقش‌های نمونه برای نمایش ثابت مانده‌اند.</p>
        {people.filter((person) => !person.is_sample).map((person) => (
          <div key={person.id} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 180px", gap: 12, alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <div>
              <strong>{person.full_name}</strong>
              <div className="muted">{person.email}</div>
            </div>
            <select className="search" style={{ width: "100%" }} value={person.owner ? "admin" : person.role} disabled={person.owner} onChange={async (event) => {
              const next = event.target.value;
              await api("/api/settings/staff", { method: "PATCH", body: JSON.stringify({ id: person.id, role: next }) });
              setPeople((rows) => rows.map((row) => row.id === person.id ? { ...row, role: next } : row));
              setSaved("نقش ذخیره شد");
            }}>
              {ROLES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </div>
        ))}
      </div> : null}
      {realRole === "admin" ? <div className="card">
        <h3>پیش‌نمایش نقش و دسترسی</h3>
        <p className="muted">ورود همچنان با حساب Grok Bot است. این انتخاب فقط منو و دسترسی همین میز کار را برای آزمایش نقش عوض می‌کند. مالک برنامه همیشه مدیر سیستم می‌ماند و پیش‌نمایش نقش او را از CRM قفل نمی‌کند.</p>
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
      {realRole === "admin" ? <div className="card">
        <h3>اتصال به BPMS ملاصدرا</h3>
        <p className="muted">{bpms?.note ?? "وضعیت اتصال خوانده نشد."}</p>
        <p>حالت: {bpms?.mode === "ready" ? "آماده اتصال" : "نمایشی"} · توکن: {bpms?.tokenConfigured ? "تنظیم شده" : "تنظیم نشده"}</p>
        <p className="muted">کلیدها فقط از کارت Secrets خوانده می‌شوند: {(bpms?.secrets ?? ["OPERATON_BASE_URL", "OPERATON_TOKEN"]).join("، ")}</p>
        <label className="field">
          نشانی پایه
          <input value={bpmsUrl} onChange={(e) => setBpmsUrl(e.target.value)} placeholder="https://bpms.example.com" />
        </label>
        <button className="btn secondary" style={{ marginTop: 8 }} onClick={async () => {
          const data = await api<NonNullable<typeof bpms>>("/api/settings/bpms", { method: "PATCH", body: JSON.stringify({ baseUrl: bpmsUrl }) });
          setBpms(data);
          setSaved("نشانی BPMS ذخیره شد. توکن در پایگاه داده ذخیره نمی‌شود.");
        }}>ذخیره نشانی</button>
        {(bpms?.mappings ?? []).map((item) => (
          <div key={item.process_key} className="muted">{item.service}: {item.process_key} → {item.bpmn_process_key}</div>
        ))}
      </div> : null}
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
