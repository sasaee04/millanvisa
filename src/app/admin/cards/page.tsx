"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

type Card = {
  id: string;
  title: string;
  goal: string | null;
  sipoc: Record<string, string> | string;
  steps: string[] | string;
  roles: string[] | string;
  documents: string[] | string;
  kpis: string[] | string;
  risks: string[] | string;
  tariff: string | null;
  sla: string | null;
  status: string;
  is_sample: boolean;
};

function listOf(value: string[] | string) {
  return Array.isArray(value) ? value.join("\n") : String(value ?? "");
}
function sipocOf(value: Record<string, string> | string) {
  return typeof value === "string" ? JSON.parse(value) as Record<string, string> : value;
}

export default function AdminCardsPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [archive, setArchive] = useState<{ id: string; title: string; created_at: string; is_sample: boolean }[]>([]);
  const [selected, setSelected] = useState<Card | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ cards: Card[]; archive: typeof archive }>("/api/admin/cards");
    setCards(data.cards);
    setArchive(data.archive);
    setSelected((prev) => data.cards.find((item) => item.id === prev?.id) ?? data.cards[0] ?? null);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  return (
    <div className="grid">
      <div className="topbar"><div><h1>شناسنامه خدمت و مستندات</h1><p className="muted">هدف، SIPOC، مراحل، نقش، مدرک، شاخص، ریسک، تعرفه و SLA. چاپ، PDF و Word.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="chips">
        {cards.map((card) => <button key={card.id} className={`chip ${selected?.id === card.id ? "on" : ""}`} onClick={() => setSelected(card)}>{card.title}{card.is_sample ? " · نمونه" : ""}</button>)}
      </div>
      {selected ? <div className="card grid">
        <label className="field">عنوان<input value={selected.title} onChange={(e) => setSelected({ ...selected, title: e.target.value })} /></label>
        <label className="field">هدف<textarea value={selected.goal ?? ""} onChange={(e) => setSelected({ ...selected, goal: e.target.value })} /></label>
        {([["suppliers", "تأمین‌کنندگان"], ["inputs", "ورودی‌ها"], ["process", "فرایند"], ["outputs", "خروجی‌ها"], ["customers", "مشتریان"]] as const).map(([key, label]) => (
          <label key={key} className="field">{label}<input value={sipocOf(selected.sipoc)[key] ?? ""} onChange={(e) => setSelected({ ...selected, sipoc: { ...sipocOf(selected.sipoc), [key]: e.target.value } })} /></label>
        ))}
        <label className="field">مراحل<textarea value={listOf(selected.steps)} onChange={(e) => setSelected({ ...selected, steps: e.target.value.split("\n") })} /></label>
        <label className="field">نقش‌ها<textarea value={listOf(selected.roles)} onChange={(e) => setSelected({ ...selected, roles: e.target.value.split("\n") })} /></label>
        <label className="field">مدارک<textarea value={listOf(selected.documents)} onChange={(e) => setSelected({ ...selected, documents: e.target.value.split("\n") })} /></label>
        <label className="field">شاخص‌ها<textarea value={listOf(selected.kpis)} onChange={(e) => setSelected({ ...selected, kpis: e.target.value.split("\n") })} /></label>
        <label className="field">ریسک‌ها<textarea value={listOf(selected.risks)} onChange={(e) => setSelected({ ...selected, risks: e.target.value.split("\n") })} /></label>
        <label className="field">تعرفه<input value={selected.tariff ?? ""} onChange={(e) => setSelected({ ...selected, tariff: e.target.value })} /></label>
        <label className="field">SLA<input value={selected.sla ?? ""} onChange={(e) => setSelected({ ...selected, sla: e.target.value })} /></label>
        <div className="action-bar">
          <button className="btn" onClick={async () => {
            await api("/api/admin/cards", { method: "PUT", body: JSON.stringify({
              ...selected,
              sipoc: sipocOf(selected.sipoc),
              steps: listOf(selected.steps).split("\n").filter(Boolean),
              roles: listOf(selected.roles).split("\n").filter(Boolean),
              documents: listOf(selected.documents).split("\n").filter(Boolean),
              kpis: listOf(selected.kpis).split("\n").filter(Boolean),
              risks: listOf(selected.risks).split("\n").filter(Boolean),
              status: "published",
            }) });
            await load();
          }}>ذخیره و بایگانی</button>
          <a className="btn secondary" href={`/api/admin/cards?id=${selected.id}&format=print`} target="_blank">چاپ / PDF</a>
          <a className="btn secondary" href={`/api/admin/cards?id=${selected.id}&format=word`}>خروجی Word</a>
        </div>
      </div> : null}
      <div className="card">
        <h3>بایگانی مستندات</h3>
        {archive.map((item) => <div key={item.id}>{item.title} {item.is_sample ? <span className="sample">نمونه</span> : null} · {formatJalali(item.created_at, true)}</div>)}
      </div>
    </div>
  );
}
