"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { PageHeader } from "@/components/ui";

export default function ResumePage() {
  const [fullName, setFullName] = useState("");
  const [education, setEducation] = useState("");
  const [work, setWork] = useState("");
  const [languages, setLanguages] = useState("");
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ resume: { full_name: string | null; education: string | null; work_history: string | null; languages: string | null } | null }>("/api/site?view=resume")
      .then((data) => {
        if (!data.resume) return;
        setFullName(data.resume.full_name ?? "");
        setEducation(data.resume.education ?? "");
        setWork(data.resume.work_history ?? "");
        setLanguages(data.resume.languages ?? "");
      })
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div>
      <PageHeader title="رزومه مهاجرتی" description="پیش‌نویس رزومه برای حساب شما ذخیره می‌شود. سابقه نمونه نمایش داده نمی‌شود." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <label className="field">نام<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
        <label className="field">تحصیلات<textarea rows={3} value={education} onChange={(e) => setEducation(e.target.value)} /></label>
        <label className="field">سابقه کار<textarea rows={3} value={work} onChange={(e) => setWork(e.target.value)} /></label>
        <label className="field">زبان‌ها<textarea rows={2} value={languages} onChange={(e) => setLanguages(e.target.value)} /></label>
        <button className="btn" onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "resume", full_name: fullName, education, work_history: work, languages }) });
          setSaved("رزومه ذخیره شد.");
        }}>ذخیره رزومه</button>
        {saved ? <p className="muted">{saved}</p> : null}
      </div>
    </div>
  );
}
