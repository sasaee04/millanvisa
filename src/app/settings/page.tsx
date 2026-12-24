"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { MODELS } from "@/lib/catalog";

export default function SettingsPage() {
  const [model, setModel] = useState("gemini-flash-lite-latest");
  const [configured, setConfigured] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    api<{ model: string; geminiConfigured: boolean; missingMessage: string | null }>("/api/settings").then((data) => {
      setModel(data.model);
      setConfigured(data.geminiConfigured);
      setMessage(data.missingMessage);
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
    </div>
  );
}
