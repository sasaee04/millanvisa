"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PublicShell } from "@/components/ui";

type Item = { id: string; display_name: string; body: string; rating: number | null; is_sample: boolean };

export default function TestimonialsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [staff, setStaff] = useState(false);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ items: Item[] }>("/api/public/site?view=testimonials");
    setItems(data.items);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    api<{ signedIn: boolean; kind: string }>("/api/auth/session").then((session) => setStaff(session.signedIn && session.kind === "staff")).catch(() => setStaff(false));
  }, []);

  return (
    <PublicShell kicker="میلان ویزا · نظرات" title="نظرهای منتشرشده" description="فقط نظرهایی که در سامانه ثبت و منتشر شده‌اند نمایش داده می‌شود.">
      {error ? <div className="banner">{error}</div> : null}
      {staff ? (
        <div className="card grid">
          <input className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام نمایشی" />
          <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="متن نظر" />
          <button className="btn" disabled={!name.trim() || !body.trim()} onClick={async () => {
            await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "testimonial", display_name: name, body }) });
            setName("");
            setBody("");
            await load();
          }}>انتشار نظر</button>
        </div>
      ) : null}
      {items.length === 0 ? <EmptyState title="هنوز نظری منتشر نشده" /> : null}
      {items.map((item) => (
        <div key={item.id} className="card">
          <strong>{item.display_name}</strong>
          <p>{item.body}</p>
          {item.is_sample ? <span className="sample">نمونه</span> : null}
        </div>
      ))}
    </PublicShell>
  );
}
