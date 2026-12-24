"use client";

import { useState } from "react";
import { api } from "@/lib/client";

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
    <div className="grid" style={{ maxWidth: 640, margin: "24px auto" }}>
      <div className="card">
        <h1>پیگیری درخواست</h1>
        <p className="muted">فقط نام کوچک و مرحله نمایش داده می‌شود.</p>
        <label className="field">
          کد رهگیری
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="REQ-1405-0001" />
        </label>
        <button className="btn" style={{ marginTop: 12 }} disabled={!code.trim()} onClick={lookup}>پیگیری</button>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {result ? (
        <div className="card">
          <strong>{result.first_name}</strong>
          <p>خدمت: {result.service ?? "—"}</p>
          <p>مرحله: {result.stage}</p>
          <p>وضعیت: {result.status}</p>
          <p className="muted">{result.tracking_code}</p>
        </div>
      ) : null}
    </div>
  );
}
