"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PageHeader } from "@/components/ui";

export default function TravelPlannerPage() {
  const [items, setItems] = useState<{ id: string; title: string; destination: string | null; notes: string | null }[]>([]);
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ items: typeof items }>("/api/site?view=travel");
    setItems(data.items);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  return (
    <div>
      <PageHeader title="برنامه سفر" description="یادداشت سفر در سامانه ذخیره می‌شود. رزرو پرواز یا اقامت به سرویس بیرونی وصل نیست." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="banner">رزرو زنده پرواز و هتل وصل نیست.</div>
      <div className="card grid">
        <input className="search" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان برنامه" />
        <input className="search" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="مقصد" />
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="یادداشت" />
        <button className="btn" disabled={!title.trim()} onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "travel", title, destination, notes }) });
          setTitle(""); setDestination(""); setNotes("");
          await load();
        }}>ذخیره برنامه</button>
      </div>
      {items.length === 0 ? <EmptyState title="برنامه‌ای ثبت نشده" /> : null}
      {items.map((item) => (
        <div key={item.id} className="card" style={{ marginTop: 8 }}>
          <strong>{item.title}</strong>
          <div className="muted">{item.destination || "مقصد ثبت نشده"}</div>
          <p>{item.notes}</p>
        </div>
      ))}
    </div>
  );
}
