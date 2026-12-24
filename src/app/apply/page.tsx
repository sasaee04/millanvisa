"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { JalaliDatePicker, PublicShell, Stepper } from "@/components/ui";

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
  const step = done ? 2 : picked ? 1 : 0;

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
    <PublicShell
      kicker="میلان ویزا · پذیرش خدمت"
      title="درخواست مشاوره و پذیرش پرونده"
      description="صدور ویزا تضمین نمی‌شود. پس از ثبت، کد رهگیری دریافت می‌کنید و کارشناس برای ادامه مسیر با شما تماس می‌گیرد."
    >
      <div className="trust">
        <div className="card"><strong>دفتر ونک</strong><div className="muted">مشاوره حضوری با وقت قبلی</div></div>
        <div className="card"><strong>پیگیری شفاف</strong><div className="muted">کد رهگیری پس از ثبت درخواست</div></div>
        <div className="card"><strong>حریم اطلاعات</strong><div className="muted">نمایش عمومی فقط نام کوچک و مرحله</div></div>
      </div>
      <Stepper steps={["انتخاب خدمت", "تکمیل مشخصات", "دریافت کد"]} current={step} />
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
        <label className={`field ${fullName.trim() ? "" : ""}`}>نام<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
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
            ) : field.type === "date" ? (
              <JalaliDatePicker value={form[field.key] ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, [field.key]: value }))} />
            ) : (
              <input type={field.type === "number" ? "number" : "text"} value={form[field.key] ?? ""} onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))} />
            )}
          </label>
        ))}
        {!fullName.trim() || !mobile.trim() ? <p className="muted">نام و موبایل برای ثبت لازم است.</p> : null}
        <button className="btn" disabled={!picked || !fullName.trim() || !mobile.trim()} onClick={submit}>ثبت درخواست</button>
      </div>
    </PublicShell>
  );
}
