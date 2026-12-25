"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, labelOf } from "@/lib/catalog";
import { formatEuro } from "@/lib/format";
import { EmptyState, PublicShell } from "@/components/ui";

type Price = { id: string; service: string; country: string; title: string; amount_eur: number; notes: string | null; is_sample: boolean };

export default function PricingPage() {
  const [prices, setPrices] = useState<Price[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ prices: Price[] }>("/api/public/site?view=pricing").then((data) => setPrices(data.prices)).catch((err) => setError(err.message));
  }, []);
  return (
    <PublicShell kicker="میلان ویزا · هزینه‌ها" title="فهرست هزینه‌های ثبت‌شده" description="مبالغ از جدول قیمت سامانه خوانده می‌شود. ردیف نمونه جدا علامت خورده است.">
      {error ? <div className="banner">{error}</div> : null}
      {prices.length === 0 ? <EmptyState title="قیمتی ثبت نشده" /> : null}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {prices.map((item) => (
          <div key={item.id} className="card" style={{ borderRadius: 24 }}>
            <div className="stat-icon" style={{ marginBottom: 12 }}>€</div>
            <strong>{item.title}</strong>
            <div className="muted">{labelOf(SERVICES, item.service)} · {labelOf(COUNTRIES, item.country)}</div>
            <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8, color: "var(--brand)" }}>{formatEuro(item.amount_eur)}</div>
            {item.notes ? <p className="muted">{item.notes}</p> : null}
            {item.is_sample ? <span className="sample">نمونه</span> : null}
          </div>
        ))}
      </div>
    </PublicShell>
  );
}
