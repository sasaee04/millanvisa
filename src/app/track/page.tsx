"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { PublicShell, StatusPill } from "@/components/ui";

export default function TrackPage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ tracking_code: string; first_name: string; stage: string; status: string; service?: string } | null>(null);
  const [error, setError] = useState("");

  async function lookup() {
    setError("");
    setResult(null);
    try {
      setResult(await api(`/api/public/track/${encodeURIComponent(code.trim())}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "پیدا نشد");
    }
  }

  return (
    <PublicShell
      kicker="میلان ویزا · پیگیری"
      title="پیگیری درخواست"
      description="فقط نام کوچک و مرحله نمایش داده می‌شود. کد رهگیری را همان‌طور که دریافت کرده‌اید وارد کنید."
    >
      <div className="public-steps">
        <div className="card"><strong>۱. ثبت درخواست</strong><div className="muted">کد رهگیری پس از پذیرش صادر می‌شود</div></div>
        <div className="card"><strong>۲. بررسی کارشناس</strong><div className="muted">مرحله پرونده به‌روز می‌شود</div></div>
        <div className="card"><strong>۳. پیگیری امن</strong><div className="muted">اطلاعات حساس در این صفحه نیست</div></div>
      </div>
      <div className="card">
        <label className="field">
          کد رهگیری
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="REQ-1405-0001" />
        </label>
        <button className="btn" style={{ marginTop: 12 }} disabled={!code.trim()} onClick={lookup}>پیگیری</button>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {result ? (
        <div className="grid">
          <div className="hero">
            <span className="pill" style={{ background: "rgba(255,255,255,.12)", color: "#e0e7ff" }}>وضعیت کنونی: {result.status}</span>
            <h2 style={{ margin: 0 }}>{result.first_name}</h2>
            <p>{result.service ?? "خدمت ثبت‌شده"} · مرحله {result.stage}</p>
          </div>
          <div className="card grid">
            <p>مرحله: <StatusPill>{result.stage}</StatusPill></p>
            <p className="muted">{result.tracking_code}</p>
            <div className="timeline">
              {["ثبت درخواست", result.stage, result.status].map((label, index) => (
                <div key={`${label}-${index}`} className="timeline-item">
                  <div className="rail"><span className="dot" />{index < 2 ? <span className="line" /> : null}</div>
                  <div style={{ paddingBottom: 12 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </PublicShell>
  );
}
