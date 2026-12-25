"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatEuro, formatJalali, toFaDigits } from "@/lib/format";
import { PageHeader, SkeletonBlock, StatCard, StatusPill } from "@/components/ui";
import { AlertTriangle, Wallet } from "lucide-react";

type Finance = {
  revenue: number;
  receivables: number;
  overdue: { id: string; code: string; title: string }[];
  invoices: { id: string; code: string; title: string; status: string; total_eur: number; paid_eur: number; due_at: string | null; is_sample: boolean }[];
  quotes: { id: string; code: string; title: string; status: string; total_eur: number; is_sample: boolean }[];
  contracts: { id: string; code: string; title: string; status: string; accept_token: string; portal_token?: string | null }[];
  prices: { id: string; title: string; amount_eur: number; is_sample: boolean }[];
  commissions: { name: string; paid: number; commission: number }[];
  payments: { id: string; amount_eur: number; paid_at: string; note: string | null; invoice_id: string }[];
  installments: { id: string; invoice_id: string; title: string; amount_eur: number; due_at: string | null; status: string }[];
};

export default function FinancePage() {
  const [data, setData] = useState<Finance | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load() { setData(await api<Finance>("/api/os?view=finance")); }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  if (error) return <div className="banner">{error}</div>;
  if (!data) return <SkeletonBlock rows={5} />;

  return (
    <div className="grid">
      <PageHeader title="مالی و سوابق پرداخت" description="مبالغ از فاکتورهای همین سامانه است. کیف پول جداگانه وجود ندارد." />
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="hero">
        <span style={{ fontSize: 12, opacity: 0.8 }}>وصول‌شده</span>
        <div style={{ fontSize: 32, fontWeight: 800 }}>{formatEuro(data.revenue)}</div>
        <p>مطالبات {formatEuro(data.receivables)} · فاکتور معوق {toFaDigits(data.overdue.length)}</p>
      </div>
      <div className="grid kpis">
        <StatCard label="وصول‌شده" value={formatEuro(data.revenue)} icon={<Wallet size={18} />} />
        <StatCard label="مطالبات" value={formatEuro(data.receivables)} icon={<Wallet size={18} />} />
        <StatCard label="فاکتور معوق" value={toFaDigits(data.overdue.length)} icon={<AlertTriangle size={18} />} trend={{ label: data.overdue.length ? "نیاز به یادآوری" : "بدون معوق", dir: data.overdue.length ? "down" : "up" }} />
      </div>
      <button className="btn secondary" onClick={async () => { await api("/api/finance", { method: "POST", body: JSON.stringify({ action: "overdue_reminders" }) }); await load(); }}>ساخت یادآوری فاکتور معوق</button>
      <div className="lead-cards">
        {data.invoices.map((row) => (
          <div key={row.id} className="card">
            <strong>{row.code}</strong> · {row.title}
            <div className="muted">{faWord(row.status)} · {formatEuro(row.total_eur)} · {formatJalali(row.due_at)}</div>
            <Link href={`/finance/invoices/${row.id}`}>چاپ</Link>
          </div>
        ))}
      </div>
      <div className="card table-wrap leads-table">
        <h3>فاکتورها</h3>
        <table className="table">
          <thead><tr><th>شناسه</th><th>عنوان</th><th>وضعیت</th><th>مبلغ</th><th>پرداخت</th><th>سررسید</th><th></th></tr></thead>
          <tbody>
            {data.invoices.map((row) => (
              <tr key={row.id}>
                <td>{row.code}</td>
                <td>{row.title} {row.is_sample ? <span className="sample">نمونه</span> : null}</td>
                <td><StatusPill tone={row.status === "paid" ? "ok" : row.status === "overdue" ? "hot" : "warn"}>{faWord(row.status)}</StatusPill></td>
                <td>{formatEuro(row.total_eur)}</td>
                <td>{formatEuro(row.paid_eur)}</td>
                <td>{formatJalali(row.due_at)}</td>
                <td>
                  <Link href={`/finance/invoices/${row.id}`}>چاپ</Link>
                  {row.status !== "paid" ? (
                    <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => {
                      try {
                        const link = await api<{ url: string }>("/api/pay", { method: "POST", body: JSON.stringify({ invoiceId: row.id, gateway: "zarinpal" }) });
                        window.open(link.url, "_blank");
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : "ساخت لینک پرداخت انجام نشد");
                      }
                    }}>زرین‌پال</button>
                  ) : null}
                  {row.status !== "paid" ? (
                    <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => {
                      try {
                        const link = await api<{ url: string }>("/api/pay", { method: "POST", body: JSON.stringify({ invoiceId: row.id, gateway: "idpay" }) });
                        window.open(link.url, "_blank");
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : "ساخت لینک پرداخت انجام نشد");
                      }
                    }}>آیدی‌پی</button>
                  ) : null}
                  {row.status !== "paid" ? (
                    <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => { await api("/api/finance", { method: "POST", body: JSON.stringify({ action: "pay", invoiceId: row.id, amount: row.total_eur - row.paid_eur }) }); await load(); }}>ثبت پرداخت</button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>پیشنهادها و قراردادها</h3>
          {data.quotes.map((row) => (
            <div key={row.id} style={{ padding: "6px 0" }}>
              {row.code} · {row.title} · {formatEuro(row.total_eur)} · {faWord(row.status)}
              {row.status !== "accepted" ? <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => { await api("/api/finance", { method: "POST", body: JSON.stringify({ action: "quote_to_contract", quoteId: row.id }) }); await load(); }}>تبدیل به قرارداد</button> : null}
            </div>
          ))}
          {data.contracts.map((row) => (
            <div key={row.id} style={{ padding: "6px 0" }}>
              {row.code} · {row.title} · {faWord(row.status)}
              {row.portal_token ? <> · <Link href={`/p/${row.portal_token}`}>پیوند پذیرش</Link></> : null}
              <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => { await api("/api/finance", { method: "POST", body: JSON.stringify({ action: "invoice_from_contract", contractId: row.id }) }); await load(); }}>صدور فاکتور</button>
            </div>
          ))}
          <h3>اقساط</h3>
          {(data.installments ?? []).map((row) => (
            <div key={row.id}>
              {row.title} · {formatEuro(row.amount_eur)} · {faWord(row.status)} · {formatJalali(row.due_at)}
              {row.status !== "paid" ? (
                <button className="btn secondary" style={{ marginRight: 8 }} onClick={async () => {
                  const link = await api<{ url: string }>("/api/pay", { method: "POST", body: JSON.stringify({ invoiceId: row.invoice_id, installmentId: row.id, gateway: "zarinpal" }) });
                  window.open(link.url, "_blank");
                }}>لینک قسط</button>
              ) : null}
            </div>
          ))}
          <h3>رسیدها</h3>
          {data.payments.map((row) => (
            <div key={row.id}><Link href={`/finance/receipts/${row.id}`}>{formatEuro(row.amount_eur)}</Link> · {formatJalali(row.paid_at)} · {row.note}</div>
          ))}
        </div>
        <div className="card">
          <h3>کمیسیون کارشناسان</h3>
          {data.commissions.map((row) => <div key={row.name}>{row.name}: {formatEuro(row.commission)} از وصول {formatEuro(row.paid)}</div>)}
          <h3>لیست قیمت نمونه</h3>
          {data.prices.map((row) => <div key={row.id}>{row.title}: {formatEuro(row.amount_eur)}</div>)}
        </div>
      </div>
    </div>
  );
}
