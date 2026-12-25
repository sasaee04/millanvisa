"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatEuro, formatJalali } from "@/lib/format";

export default function ApplicantPaymentsPage() {
  const [invoices, setInvoices] = useState<{ id: string; code: string; title: string; total_eur: number; paid_eur: number; status: string; due_at: string | null }[]>([]);
  const [links, setLinks] = useState<{ token: string; invoice_id: string }[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ invoices: typeof invoices; payLinks: typeof links }>("/api/applicant/payments")
      .then((data) => { setInvoices(data.invoices); setLinks(data.payLinks); })
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>پرداخت‌ها</h1>
          <p className="muted">فاکتورهای همین پرونده. اگر لینک پرداخت باشد از همان استفاده کنید.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {invoices.length === 0 ? <div className="card"><p>فاکتوری ثبت نشده است.</p><a href="/me">بازگشت به دوقلو</a></div> : null}
      {invoices.map((invoice) => {
        const link = links.find((row) => row.invoice_id === invoice.id);
        return (
          <div key={invoice.id} className="card">
            <strong>{invoice.title}</strong>
            <div className="muted">{invoice.code} · {formatEuro(invoice.paid_eur)} از {formatEuro(invoice.total_eur)} · {formatJalali(invoice.due_at, true)}</div>
            {link ? <a className="btn" href={`/pay/${link.token}`}>پرداخت</a> : null}
          </div>
        );
      })}
    </div>
  );
}
