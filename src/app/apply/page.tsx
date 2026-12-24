"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Service = {
  process_key: string;
  name: string;
  description: string | null;
  form_schema: { fields?: { key: string; label: string; type: string; required?: boolean; options?: string[]; showIf?: { field: string; equals: string } | null }[] };
  is_sample: boolean;
};

export default function ApplyPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [picked, setPicked] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const service = services.find((item) => item.process_key === picked);

  useEffect(() => {
    api<{ services: Service[] }>("/api/public/services").then((data) => setServices(data.services)).catch((err) => setError(err.message));
  }, []);

  async function submit() {
    setError("");
    try {
      const result = await api<{ message: string; tracking_code: string }>("/api/public/apply", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, mobile, email, process_key: picked, form_data: form }),
      });
      setDone(`${result.message} کد را برای پیگیری نگه دارید.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    }
  }

  return (
    <div className="grid" style={{ maxWidth: 720, margin: "24px auto" }}>
      <div className="card">
        <h1>پذیرش خدمت میلان ویزا</h1>
        <p className="muted">صدور ویزا تضمین نمی‌شود. پس از ثبت، کد رهگیری دریافت می‌کنید.</p>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {done ? <div className="card">{done}</div> : null}
      <div className="card grid">
        <div className="chips">
          {services.map((item) => (
            <button key={item.process_key} className={`chip ${picked === item.process_key ? "on" : ""}`} onClick={() => { setPicked(item.process_key); setForm({}); }}>
              {item.name}{item.is_sample ? " · نمونه" : ""}
            </button>
          ))}
        </div>
        {service ? <p className="muted">{service.description}</p> : null}
        <label className="field">نام<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
        <label className="field">موبایل<input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="۰۹۱۲..." /></label>
        <label className="field">ایمیل<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {(service?.form_schema.fields ?? []).filter((field) => !field.showIf?.field || form[field.showIf.field] === field.showIf.equals).map((field) => (
          <label key={field.key} className="field">
            {field.label}{field.required ? " *" : ""}
            {field.type === "textarea" ? (
              <textarea value={form[field.key] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))} />
            ) : field.type === "select" ? (
              <select value={form[field.key] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}>
                <option value="">انتخاب کنید</option>
                {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : field.type === "boolean" ? (
              <select value={form[field.key] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}>
                <option value="">—</option>
                <option value="true">بله</option>
                <option value="false">خیر</option>
              </select>
            ) : (
              <input type={field.type === "number" ? "number" : field.type === "date" ? "text" : "text"} placeholder={field.type === "date" ? "۱۴۰۵/۰۱/۰۱" : undefined} value={form[field.key] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))} />
            )}
          </label>
        ))}
        <button className="btn" disabled={!picked || !fullName.trim() || !mobile.trim()} onClick={submit}>ثبت درخواست</button>
      </div>
    </div>
  );
}
