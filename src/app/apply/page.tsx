"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/catalog";
import { JalaliDatePicker, PublicShell, Stepper } from "@/components/ui";

type Service = {
  process_key: string;
  name: string;
  description: string | null;
  country?: string;
  form_schema: { fields?: { key: string; label: string; type: string; required?: boolean; options?: string[]; showIf?: { field: string; equals: string } | null }[] };
  is_sample: boolean;
};

function countryLabel(id?: string) {
  return COUNTRIES.find((item) => item.id === id)?.label ?? "اسپانیا";
}

function ApplyForm() {
  const params = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [picked, setPicked] = useState("");
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState<Record<string, string>>({ destination_country: "اسپانیا" });
  const [done, setDone] = useState("");
  const [tracking, setTracking] = useState("");
  const [error, setError] = useState("");
  const service = services.find((item) => item.process_key === picked);

  useEffect(() => {
    api<{ services: Service[] }>("/api/public/services").then((data) => {
      const ordered = [...data.services].sort((a, b) => Number(b.country === "spain") - Number(a.country === "spain"));
      setServices(ordered);
      const wanted = params.get("service") ?? "";
      const chosen = ordered.find((item) => item.process_key === wanted) ?? ordered.find((item) => item.country === "spain");
      if (chosen) {
        setPicked(chosen.process_key);
        setForm((prev) => ({ ...prev, destination_country: countryLabel(chosen.country) }));
      }
    }).catch((err) => setError(err.message));
  }, [params]);

  function setField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit() {
    setError("");
    try {
      const result = await api<{ message: string; tracking_code: string }>("/api/public/apply", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, mobile, email, process_key: picked, form_data: form }),
      });
      setDone(result.message);
      setTracking(result.tracking_code);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    }
  }

  return (
    <PublicShell
      kicker="میلان ویزا · پذیرش خدمت"
      title="ثبت درخواست ویزا"
      description="صدور ویزا تضمین نمی‌شود. پس از ثبت، کد رهگیری دریافت می‌کنید و کارشناس برای ادامه مسیر با شما تماس می‌گیرد."
    >
      <Stepper steps={["خدمت", "هویت", "مقصد و سابقه", "بازبینی"]} current={Math.min(step, 3)} />
      {error ? <div className="banner">{error}</div> : null}
      {done ? (
        <div className="card grid">
          <h2>درخواست ثبت شد</h2>
          <p>{done}</p>
          <p>کد رهگیری: {tracking}</p>
          <p>قدم بعدی: حساب بسازید یا وارد شوید تا همین درخواست در دوقلوی دیجیتال پرونده دیده شود.</p>
          <div className="action-bar">
            <a className="btn" href="/register">ساخت حساب و دیدن پرونده</a>
            <a className="btn secondary" href="/login">ورود</a>
            <a className="btn secondary" href={`/track?code=${encodeURIComponent(tracking)}`}>پیگیری</a>
          </div>
        </div>
      ) : null}
      {step === 0 ? (
        <div className="card grid">
          <div className="chips">
            {services.map((item) => (
              <button key={item.process_key} className={`chip ${picked === item.process_key ? "on" : ""}`} onClick={() => { setPicked(item.process_key); setForm({ destination_country: countryLabel(item.country) }); }}>
                {item.name}{item.is_sample ? " · نمونه" : ""}
              </button>
            ))}
          </div>
          {service ? <p className="muted">{service.description}</p> : null}
          <button className="btn" disabled={!picked} onClick={() => setStep(1)}>ادامه</button>
        </div>
      ) : null}
      {step === 1 ? (
        <div className="card grid">
          <label className="field">نام<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
          <label className="field">موبایل<input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="۰۹۱۲..." /></label>
          <label className="field">ایمیل<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">نام (به انگلیسی)<input value={form.first_name_en ?? ""} onChange={(e) => setField("first_name_en", e.target.value)} /></label>
          <label className="field">نام خانوادگی (به انگلیسی)<input value={form.last_name_en ?? ""} onChange={(e) => setField("last_name_en", e.target.value)} /></label>
          <label className="field">شماره پاسپورت<input value={form.passport_number ?? ""} onChange={(e) => setField("passport_number", e.target.value)} /></label>
          <label className="field">تاریخ انقضای پاسپورت<JalaliDatePicker value={form.passport_expiry ?? ""} onChange={(value) => setField("passport_expiry", value)} /></label>
          <div className="action-bar">
            <button className="btn secondary" onClick={() => setStep(0)}>قبلی</button>
            <button className="btn" disabled={!fullName.trim() || !mobile.trim()} onClick={() => setStep(2)}>ادامه</button>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div className="card grid">
          <label className="field">کشور مقصد<input value={form.destination_country ?? ""} onChange={(e) => setField("destination_country", e.target.value)} /></label>
          <label className="field">سابقه تحصیل<textarea rows={3} value={form.education_history ?? ""} onChange={(e) => setField("education_history", e.target.value)} /></label>
          <label className="field">سابقه کار<textarea rows={3} value={form.work_history ?? ""} onChange={(e) => setField("work_history", e.target.value)} /></label>
          {(service?.form_schema.fields ?? []).filter((field) => !field.showIf?.field || form[field.showIf.field] === field.showIf.equals).map((field) => (
            <label key={field.key} className="field">
              {field.label}{field.required ? " *" : ""}
              {field.type === "textarea" ? (
                <textarea value={form[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} />
              ) : field.type === "select" ? (
                <select value={form[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)}>
                  <option value="">انتخاب کنید</option>
                  {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : field.type === "boolean" ? (
                <select value={form[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)}>
                  <option value="">—</option>
                  <option value="true">بله</option>
                  <option value="false">خیر</option>
                </select>
              ) : field.type === "date" ? (
                <JalaliDatePicker value={form[field.key] ?? ""} onChange={(value) => setField(field.key, value)} />
              ) : (
                <input type={field.type === "number" ? "number" : "text"} value={form[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} />
              )}
            </label>
          ))}
          <div className="action-bar">
            <button className="btn secondary" onClick={() => setStep(1)}>قبلی</button>
            <button className="btn" onClick={() => setStep(3)}>بازبینی</button>
          </div>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="card grid">
          <p>خدمت: {service?.name}</p>
          <p>نام: {fullName}</p>
          <p>موبایل: {mobile}</p>
          <p>ایمیل: {email || "—"}</p>
          <p>مقصد: {form.destination_country || "—"}</p>
          <div className="action-bar">
            <button className="btn secondary" onClick={() => setStep(2)}>قبلی</button>
            <button className="btn" disabled={!picked || !fullName.trim() || !mobile.trim()} onClick={submit}>ثبت درخواست</button>
          </div>
        </div>
      ) : null}
    </PublicShell>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={<div className="card" style={{ margin: 24 }}>در حال آماده‌سازی درخواست...</div>}>
      <ApplyForm />
    </Suspense>
  );
}
