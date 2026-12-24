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
