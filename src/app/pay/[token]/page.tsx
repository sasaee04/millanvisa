"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatEuro, formatJalali, toFaDigits } from "@/lib/format";
import { PublicShell, SkeletonBlock } from "@/components/ui";

export default function PayPage() {
  const params = useParams<{ token: string }>();
  const search = useSearchParams();
  const [data, setData] = useState<{ intent: { gateway: string; amount_eur: number; amount_irr: number; status: string; expires_at?: string | null }; invoice: { code: string; title: string } | null; mode: string } | null>(null);
  const [error, setError] = useState("");
  async function load() { setData(await api(`/api/pay/${params.token}`)); }
  useEffect(() => { load().catch((err) => setError(err.message)); }, [params.token]);
  if (error) return <div className="banner" style={{ margin: 24 }}>{error}</div>;
  if (!data) return <div style={{ padding: 24 }}><SkeletonBlock rows={4} /></div>;
  return (
    <PublicShell kicker="میلان ویزا · پرداخت" title={`پرداخت فاکتور ${data.invoice?.code ?? ""}`} description="مبالغ نمونه هستند تا وقتی درگاه واقعی وصل شود.">
      <div className="card">
        <p>{data.invoice?.title}</p>
        <p>مبلغ: {formatEuro(data.intent.amount_eur)} · معادل نمونه {toFaDigits(data.intent.amount_irr)} ریال</p>
        <p className="muted">درگاه: {data.intent.gateway === "idpay" ? "آیدی‌پی" : "زرین‌پال"} · {data.mode === "live" ? "زنده" : "نمایشی"}</p>
        {data.intent.expires_at && data.intent.status !== "paid" ? <p className="muted">مهلت این لینک تا {formatJalali(data.intent.expires_at, true)} است.</p> : null}
        {search.get("ok") || data.intent.status === "paid" ? <p>پرداخت ثبت شد.</p> : null}
        {data.intent.status !== "paid" && data.mode === "demo" ? (
          <button className="btn" onClick={async () => { await api(`/api/pay/${params.token}`, { method: "POST" }); await load(); }}>پرداخت نمایشی</button>
        ) : null}
        {data.mode === "demo" ? <p className="muted">تا وقتی شناسه پذیرنده زرین‌پال یا کلید آیدی‌پی وارد نشود، پرداخت واقعی انجام نمی‌شود.</p> : null}
      </div>
    </PublicShell>
  );
}
