"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatEuro, toFaDigits } from "@/lib/format";

type Intel = {
  score: number;
  score_reasons: string[];
  win_probability: number;
  value_eur: number;
  weighted_eur: number;
  churn_label: string;
  risk_reason: string;
  days_since_last_contact: number | null;
  next_best_action: string;
  stalled: boolean;
  timeline: { channel: string; direction: string; summary: string }[];
};

export function IntelligenceCard({ leadId, refreshKey }: { leadId: string; refreshKey?: string }) {
  const [data, setData] = useState<Intel | null>(null);
  useEffect(() => {
    api<{ intelligence: Intel }>(`/api/intelligence?leadId=${encodeURIComponent(leadId)}`)
      .then((result) => setData(result.intelligence))
      .catch(() => setData(null));
  }, [leadId, refreshKey]);
  if (!data) return null;
  return (
    <div className="card">
      <h3>هوش فروش</h3>
      <p>امتیاز {toFaDigits(data.score)} · احتمال برد {toFaDigits(data.win_probability)}٪ · ارزش وزنی {formatEuro(data.weighted_eur)}</p>
      <p>{data.churn_label}: {data.risk_reason}</p>
      <p className="muted">آخرین تماس: {data.days_since_last_contact == null ? "ثبت نشده" : `${toFaDigits(data.days_since_last_contact)} روز پیش`}</p>
      <p><strong>اقدام بعدی:</strong> {data.next_best_action}</p>
      {data.stalled ? <p className="banner">پیشنهاد معطل مانده است.</p> : null}
      {data.score_reasons.map((reason) => <div key={reason} className="muted">{toFaDigits(reason)}</div>)}
      {data.timeline.slice(0, 4).map((item, index) => (
        <div key={index} className="muted">{item.channel} · {item.direction} · {item.summary}</div>
      ))}
    </div>
  );
}
