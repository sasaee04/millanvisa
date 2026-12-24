"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, toFaDigits } from "@/lib/format";

type Crm = {
  contacts: { id: string; full_name: string; phone: string | null; city: string | null; company_name: string | null; is_sample: boolean }[];
  companies: { id: string; name: string; city: string | null; notes: string | null; is_sample: boolean }[];
  staff: { id: string; full_name: string; role: string }[];
};

export default function ContactsPage() {
  const [data, setData] = useState<Crm | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Crm>("/api/os?view=crm").then(setData).catch((err) => setError(err.message));
  }, []);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری مخاطبان...</p>;
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>مخاطبان و شرکت‌ها</h1>
          <p className="muted">دفترچه CRM متصل به سرنخ‌ها. ردیف‌های نمونه برچسب دارند.</p>
        </div>
        <a className="btn secondary" href="/api/export">خروجی CSV</a>
      </div>
      <div className="card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={async () => { const name = prompt("نام مخاطب"); if (!name) return; await api("/api/crm", { method: "POST", body: JSON.stringify({ action: "contact", full_name: name }) }); const next = await api<Crm>("/api/os?view=crm"); setData(next); }}>مخاطب جدید</button>
        <button className="btn secondary" onClick={async () => { const name = prompt("نام شرکت"); if (!name) return; await api("/api/crm", { method: "POST", body: JSON.stringify({ action: "company", name }) }); const next = await api<Crm>("/api/os?view=crm"); setData(next); }}>شرکت جدید</button>
      </div>
      <div className="grid charts">
        <div className="card table-wrap">
          <h3>مخاطبان · {toFaDigits(data.contacts.length)}</h3>
          <table className="table">
            <thead><tr><th>نام</th><th>تلفن</th><th>شرکت</th><th>شهر</th></tr></thead>
            <tbody>
              {data.contacts.map((row) => (
                <tr key={row.id}>
                  <td>{row.full_name} {row.is_sample ? <span className="sample">نمونه</span> : null}</td>
                  <td>{row.phone ? toFaDigits(row.phone) : "—"}</td>
                  <td>{row.company_name ?? "—"}</td>
                  <td>{row.city ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>شرکت‌ها</h3>
          {data.companies.map((row) => (
            <div key={row.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{row.name}</strong> {row.is_sample ? <span className="sample">نمونه</span> : null}
              <div className="muted">{row.city} · {row.notes}</div>
            </div>
          ))}
          <h3>کارشناسان</h3>
          {data.staff.map((row) => (
            <div key={row.id}>{row.full_name} · {faWord(row.role)}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
