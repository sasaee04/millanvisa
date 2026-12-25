"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

type Row = { id: string; referrer_name: string; referred_name: string; referred_phone: string | null; note: string | null; status: string; created_at: string };

export default function ReferralPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [referrer, setReferrer] = useState("");
  const [referred, setReferred] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ items: Row[] }>("/api/site?view=referrals");
    setItems(data.items);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  return (
    <div>
      <PageHeader title="معرفی" description="معرفی‌ها در سامانه ثبت می‌شوند. پاداش خودکاری پرداخت نمی‌شود." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <input className="search" value={referrer} onChange={(e) => setReferrer(e.target.value)} placeholder="نام معرف" />
        <input className="search" value={referred} onChange={(e) => setReferred(e.target.value)} placeholder="نام معرفی‌شده" />
        <input className="search" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="تلفن معرفی‌شده" />
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="یادداشت" />
        <button className="btn" disabled={!referrer.trim() || !referred.trim()} onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "referral", referrer_name: referrer, referred_name: referred, referred_phone: phone, note }) });
          setReferrer(""); setReferred(""); setPhone(""); setNote("");
          await load();
        }}>ثبت معرفی</button>
      </div>
      {items.length === 0 ? <EmptyState title="معرفی ثبت نشده" /> : null}
      {items.map((item) => (
        <div key={item.id} className="card" style={{ marginTop: 8 }}>
          <strong>{item.referred_name}</strong>
          <div className="muted">معرف: {item.referrer_name} · {formatJalali(item.created_at)}</div>
        </div>
      ))}
    </div>
  );
}
