"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

type Item = { key: string; title: string; href: string; at: string | null; read: boolean };

export default function NotificationsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ items: Item[] }>("/api/site?view=notifications");
    setItems(data.items);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  return (
    <div className="grid" style={{ gap: 16 }}>
      <PageHeader title="مرکز اعلان‌ها و پیام‌های سیستم" description="صف تأیید و کارهای باز از داده‌های واقعی سامانه." actions={
        <button className="btn secondary" onClick={async () => {
          try {
            for (const item of items.filter((row) => !row.read)) {
              await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "read-notification", key: item.key }) });
            }
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "ثبت خواندن انجام نشد");
          }
        }}>علامت‌گذاری همه به‌عنوان خوانده‌شده</button>
      } />
      {error ? <div className="banner">{error}</div> : null}
      {items.length === 0 ? <EmptyState title="اعلان بازی نیست" /> : null}
      {items.map((item) => (
        <div key={item.key} className="card" style={{ position: "relative", overflow: "hidden", opacity: item.read ? 0.72 : 1, borderColor: item.read ? "var(--line)" : "color-mix(in srgb, var(--brand) 28%, var(--line))" }}>
          {!item.read ? <span style={{ position: "absolute", top: 0, right: 0, width: 6, height: "100%", background: "#4f46e5" }} /> : null}
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <div className="stat-icon">{item.key.startsWith("approval:") ? "!" : "•"}</div>
            <div>
              <strong>{item.title}</strong>
              <div className="muted">{item.at ? formatJalali(item.at, true) : "بدون زمان"}</div>
              <Link href={item.href}>مشاهده</Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
