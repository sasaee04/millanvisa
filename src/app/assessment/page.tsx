"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/catalog";
import { PublicShell, Stepper } from "@/components/ui";

const GOALS = ["ویزای تحصیلی", "ویزای کاری", "سرمایه‌گذاری / ثبت شرکت", "ویزای توریستی", "اقامت تمکن مالی"];

export default function AssessmentPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(GOALS[0]);
  const [country, setCountry] = useState<string>(COUNTRIES[0]?.label ?? "");
  const [language, setLanguage] = useState("مدرک زبان دارم");
  const [funds, setFunds] = useState("تمکن آماده است");
  const [error, setError] = useState("");

  async function finish() {
    setError("");
    try {
      const result = await api<{ id: string }>("/api/public/site", {
        method: "POST",
        body: JSON.stringify({ kind: "assessment", goal, country, language, funds }),
      });
      router.push(`/assessment/results?id=${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    }
  }

  return (
    <PublicShell kicker="میلان ویزا · ارزیابی" title="ارزیابی اولیه پرونده" description="چهار پرسش کوتاه. نتیجه شانس سفارت نیست و فقط برای شروع بررسی کارشناس است.">
      <Stepper steps={["هدف", "کشور", "زبان", "تمکن"]} current={step} />
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          {step === 0 ? GOALS.map((item) => (
            <button key={item} type="button" className={`choice-card ${goal === item ? "on" : ""}`} onClick={() => setGoal(item)}><strong>{item}</strong></button>
          )) : null}
          {step === 1 ? COUNTRIES.map((item) => (
            <button key={item.id} type="button" className={`choice-card ${country === item.label ? "on" : ""}`} onClick={() => setCountry(item.label)}><strong>{item.label}</strong></button>
          )) : null}
          {step === 2 ? ["مدرک زبان دارم", "در حال آماده‌سازی", "مدرک زبان ندارم"].map((item) => (
            <button key={item} type="button" className={`choice-card ${language === item ? "on" : ""}`} onClick={() => setLanguage(item)}><strong>{item}</strong></button>
          )) : null}
          {step === 3 ? ["تمکن آماده است", "در حال تهیه", "هنوز شروع نشده"].map((item) => (
            <button key={item} type="button" className={`choice-card ${funds === item ? "on" : ""}`} onClick={() => setFunds(item)}><strong>{item}</strong></button>
          )) : null}
        </div>
        <div className="action-bar">
          {step > 0 ? <button className="btn secondary" onClick={() => setStep(step - 1)}>قبلی</button> : null}
          {step < 3 ? <button className="btn" onClick={() => setStep(step + 1)}>سؤال بعدی</button> : <button className="btn" onClick={finish}>مشاهده نتیجه</button>}
        </div>
      </div>
    </PublicShell>
  );
}
