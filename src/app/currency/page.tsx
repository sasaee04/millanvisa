"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { toFaDigits } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

const CURRENCIES = ["CAD", "USD", "EUR", "AUD"];

export default function CurrencyPage() {
  const [rates, setRates] = useState<{ currency: string; rate_irr: string }[]>([]);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [rate, setRate] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ rates: { currency: string; rate_irr: string }[] }>("/api/site?view=rates");
    setRates(data.rates);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  const current = rates.find((row) => row.currency === currency);
  const converted = current && amount ? Number(amount) * Number(current.rate_irr) : null;
  return (
    <div>
      <PageHeader title="ماشین‌حساب ارز" description="نرخ را کارشناس ثبت می‌کند. نرخ زنده سفارت وصل نیست." />
      {error ? <div className="banner">{error}</div> : null}
      {rates.length === 0 ? <EmptyState title="نرخی ثبت نشده" hint="ابتدا نرخ هر ارز را به ریال وارد کنید." /> : null}
      <div className="card grid">
        <label className="field">مبلغ به ارز خارجی<input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="field">ارز
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <p>{converted == null ? "برای محاسبه، نرخ همین ارز باید ثبت شده باشد." : `معادل تقریبی: ${toFaDigits(Math.round(converted))} ریال`}</p>
      </div>
      <div className="card grid" style={{ marginTop: 12 }}>
        <strong>ثبت نرخ</strong>
        <input className="search" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="نرخ به ریال" />
        <button className="btn" disabled={!rate} onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "rate", currency, rate_irr: Number(rate) }) });
          setRate("");
          await load();
        }}>ذخیره نرخ {currency}</button>
        {rates.map((row) => <div key={row.currency}>{row.currency}: {toFaDigits(row.rate_irr)}</div>)}
      </div>
    </div>
  );
}
