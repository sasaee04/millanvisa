"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatEuro, formatJalaliLong } from "@/lib/format";

export default function ReceiptPage() {
  const params = useParams<{ id: string }>();
  const [payment, setPayment] = useState<{ amount_eur: number; paid_at: string; method: string; note: string | null } | null>(null);
  useEffect(() => {
    api<{ payments: { id: string; amount_eur: number; paid_at: string; method: string; note: string | null }[] }>("/api/os?view=finance")
      .then((data) => setPayment(data.payments.find((row) => row.id === params.id) ?? null));
  }, [params.id]);
  if (!payment) return <p className="muted">رسید پیدا نشد.</p>;
  return (
    <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
      <img src="/logo.png" alt="میلان ویزا" style={{ height: 48 }} />
      <h1>رسید دریافت وجه</h1>
      <p>موسسه حقوقی بین‌المللی میلان ویزا</p>
      <p>مبلغ: {formatEuro(payment.amount_eur)}</p>
      <p>روش: {faWord(payment.method)}</p>
      <p>تاریخ: {formatJalaliLong(payment.paid_at)}</p>
      <p>{payment.note}</p>
      <button className="btn" onClick={() => window.print()}>چاپ / PDF</button>
    </div>
  );
}
