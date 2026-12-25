"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/catalog";
import { PublicShell, Stepper } from "@/components/ui";

const GOALS = ["ویزای تحصیلی", "ویزای کاری", "الحاق خانواده", "ویزای توریستی", "اقامت تمکن مالی", "دیجیتال نومد", "سرمایه‌گذاری / ثبت شرکت"];

function spainLabel(destination: string) {
  const value = destination.trim().toLowerCase();
  if (!value || value === "spain" || value === "اسپانیا") return "اسپانیا";
  return COUNTRIES.find((item) => item.id === value || item.label === destination)?.label ?? "اسپانیا";
}

function AssessmentForm() {
  const router = useRouter();
  const params = useSearchParams();
  const presetGoal = (params.get("goal") ?? "").trim();
  const goals = useMemo(() => (presetGoal && !GOALS.includes(presetGoal) ? [presetGoal, ...GOALS] : GOALS), [presetGoal]);
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(presetGoal || GOALS[0]);
  const [country, setCountry] = useState(spainLabel(params.get("destination") ?? "Spain"));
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
    <PublicShell kicker="میلان ویزا · ارزیابی اسپانیا" title="ارزیابی اولیه مسیر اسپانیا" description="مقصد پیش‌فرض اسپانیا است. کشورهای دیگر هم قابل انتخاب‌اند. نتیجه شانس سفارت نیست.">
      <Stepper steps={["هدف", "کشور", "زبان", "تمکن"]} current={step} />
      {presetGoal ? <p className="muted">هدف نوشته‌شده: {presetGoal}</p> : null}
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          {step === 0 ? goals.map((item) => (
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

export default function AssessmentPage() {
  return (
    <Suspense fallback={<div className="card" style={{ margin: 24 }}>در حال آماده‌سازی ارزیابی...</div>}>
      <AssessmentForm />
    </Suspense>
  );
}
