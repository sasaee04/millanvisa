"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { PublicShell } from "@/components/ui";

export default function FeedbackPage() {
  const [quality, setQuality] = useState("5");
  const [nps, setNps] = useState("10");
  const [comment, setComment] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  return (
    <PublicShell kicker="میلان ویزا · نظرسنجی" title="ارزیابی رضایت" description="پاسخ شما ذخیره می‌شود و برای بهبود مشاوره استفاده می‌شود.">
      <div className="card grid">
        <label className="field">کیفیت جلسه مشاوره
          <select value={quality} onChange={(e) => setQuality(e.target.value)}>
            {["1", "2", "3", "4", "5"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">احتمال پیشنهاد به دیگران
          <select value={nps} onChange={(e) => setNps(e.target.value)}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">نظر اختیاری<textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
        <button className="btn" onClick={async () => {
          setError("");
          try {
            await api("/api/public/site", { method: "POST", body: JSON.stringify({ kind: "feedback", session_quality: Number(quality), nps_score: Number(nps), comment }) });
            setDone("نظر شما ثبت شد.");
          } catch (err) {
            setError(err instanceof Error ? err.message : "ثبت نشد");
          }
        }}>ثبت نظر</button>
        {done ? <p className="muted">{done}</p> : null}
        {error ? <p className="field-error">{error}</p> : null}
      </div>
    </PublicShell>
  );
}
