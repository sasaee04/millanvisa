"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatEuro, formatJalaliLong } from "@/lib/format";

export default function InvoicePrintPage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<{ id: string; code: string; title: string; total_eur: number; paid_eur: number; status: string; due_at: string | null } | null>(null);
  const [payUrl, setPayUrl] = useState("");
  useEffect(() => {
    api<{ invoices: { id: string; code: string; title: string; total_eur: number; paid_eur: number; status: string; due_at: string | null }[] }>("/api/os?view=finance")
      .then((data) => setInvoice(data.invoices.find((row) => row.id === params.id) ?? null));
  }, [params.id]);
  if (!invoice) return <p className="muted">فاکتور پیدا نشد.</p>;
  return (
    <div className="card" style={{ maxWidth: 720, margin: "0 auto" }}>
      <img src="/logo.png" alt="میلان ویزا" style={{ height: 48 }} />
      <h1>فاکتور {invoice.code}</h1>
      <p>موسسه حقوقی بین‌المللی میلان ویزا</p>
      <p>تهران، میدان ونک، خیابان ملاصدرا، کوچه صدر، پلاک ۱۲</p>
      <p>{invoice.title}</p>
      <p>تاریخ سررسید: {formatJalaliLong(invoice.due_at)}</p>
      <p>مبلغ کل: {formatEuro(invoice.total_eur)}</p>
      <p>پرداخت‌شده: {formatEuro(invoice.paid_eur)}</p>
      <p>مانده: {formatEuro(invoice.total_eur - invoice.paid_eur)}</p>
      <p>وضعیت: {faWord(invoice.status)}</p>
      <p className="muted">این فاکتور برای چاپ یا ذخیره PDF از مرورگر آماده است.</p>
      <button className="btn" onClick={() => window.print()}>چاپ / PDF</button>
      {invoice.status !== "paid" ? (
        <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => {
          const link = await api<{ url: string }>("/api/pay", { method: "POST", body: JSON.stringify({ invoiceId: invoice.id, gateway: "zarinpal" }) });
          setPayUrl(link.url);
        }}>لینک زرین‌پال</button>
      ) : null}
      {invoice.status !== "paid" ? (
        <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => {
          const link = await api<{ url: string }>("/api/pay", { method: "POST", body: JSON.stringify({ invoiceId: invoice.id, gateway: "idpay" }) });
          setPayUrl(link.url);
        }}>لینک آیدی‌پی</button>
      ) : null}
      {payUrl ? <p><a href={payUrl}>{payUrl}</a></p> : null}
    </div>
  );
}
