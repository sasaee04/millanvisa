"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatEuro, toFaDigits } from "@/lib/format";

export default function PayPage() {
  const params = useParams<{ token: string }>();
  const search = useSearchParams();
  const [data, setData] = useState<{ intent: { gateway: string; amount_eur: number; amount_irr: number; status: string }; invoice: { code: string; title: string } | null; mode: string } | null>(null);
  const [error, setError] = useState("");
  async function load() { setData(await api(`/api/pay/${params.token}`)); }
  useEffect(() => { load().catch((err) => setError(err.message)); }, [params.token]);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <p className="muted">در حال بارگذاری پرداخت...</p>;
  return (
    <div className="card" style={{ maxWidth: 560, margin: "32px auto" }}>
      <h1>پرداخت فاکتور {data.invoice?.code}</h1>
      <p>{data.invoice?.title}</p>
      <p>مبلغ: {formatEuro(data.intent.amount_eur)} · معادل نمونه {toFaDigits(data.intent.amount_irr)} ریال</p>
      <p className="muted">درگاه: {data.intent.gateway === "idpay" ? "آیدی‌پی" : "زرین‌پال"} · {data.mode === "live" ? "زنده" : "نمایشی"}</p>
      {search.get("ok") || data.intent.status === "paid" ? <p>پرداخت ثبت شد.</p> : null}
      {data.intent.status !== "paid" && data.mode === "demo" ? (
        <button className="btn" onClick={async () => { await api(`/api/pay/${params.token}`, { method: "POST" }); await load(); }}>پرداخت نمایشی</button>
      ) : null}
      {data.mode === "demo" ? <p className="muted">تا وقتی شناسه پذیرنده زرین‌پال یا کلید آیدی‌پی وارد نشود، پرداخت واقعی انجام نمی‌شود.</p> : null}
    </div>
  );
}
