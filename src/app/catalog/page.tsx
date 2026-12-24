"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";

type Service = {
  id: string;
  name: string;
  description: string | null;
  process_key: string;
  bpmn_process_key: string;
  is_sample: boolean;
  form_schema: { fields?: { key: string; label: string; required?: boolean }[] };
};

type RequestRow = {
  tracking_code: string;
  process_name: string;
  status: string;
  stage_label: string;
  created_at: string;
  is_sample: boolean;
  full_name: string | null;
  lifecycle_stage: string | null;
};

export default function CatalogPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ services: Service[]; requests: RequestRow[] }>("/api/catalog")
      .then((data) => {
        setServices(data.services);
        setRequests(data.requests);
      })
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>کاتالوگ خدمات</h1>
          <p className="muted">فرم پذیرش هر خدمت ویزا یا اقامت. ردیف‌های نمونه برچسب دارند.</p>
        </div>
        <div className="action-bar">
          <Link className="btn secondary" href="/apply">فرم پذیرش</Link>
          <Link className="btn secondary" href="/track">پیگیری درخواست</Link>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid charts">
        {services.map((item) => (
          <div key={item.id} className="card">
            <strong>{item.name}</strong> {item.is_sample ? <span className="sample">نمونه</span> : null}
            <p className="muted">{item.description}</p>
            <div className="muted">کلید فرایند: {item.bpmn_process_key}</div>
            <ul>
              {(item.form_schema.fields ?? []).map((field) => (
                <li key={field.key}>{field.label}{field.required ? " · الزامی" : ""}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>درخواست‌های ثبت‌شده · {toFaDigits(requests.length)}</h3>
        {requests.map((row) => (
          <div key={row.tracking_code} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <strong>{row.tracking_code}</strong> · {row.process_name} · {row.stage_label}
            <div className="muted">{row.full_name ?? "متقاضی"} · {row.lifecycle_stage ?? "—"} · {formatJalali(row.created_at, true)} {row.is_sample ? "· نمونه" : ""}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
