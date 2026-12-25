"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, labelOf } from "@/lib/catalog";

type Article = {
  id: string;
  country: string;
  visa_type: string;
  title: string;
  requirements: string | null;
  documents: string | null;
  timeline: string | null;
  fees: string | null;
  faqs: { q: string; a: string; sourced?: boolean }[] | string;
  sourced: boolean;
  review_note: string | null;
  source_url: string | null;
  is_sample: boolean;
};

function faqsOf(article: Article) {
  if (Array.isArray(article.faqs)) return article.faqs;
  try { return JSON.parse(String(article.faqs || "[]")) as { q: string; a: string; sourced?: boolean }[]; } catch { return []; }
}

export default function KbPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [current, setCurrent] = useState<Article | null>(null);
  const [country, setCountry] = useState("all");
  const [visa, setVisa] = useState("all");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ articles: Article[] }>("/api/kb");
    setArticles(data.articles);
    setCurrent((prev) => data.articles.find((item) => item.id === prev?.id) ?? data.articles[0] ?? null);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  const visible = useMemo(() => articles.filter((article) => (country === "all" || article.country === country) && (visa === "all" || article.visa_type === visa)), [articles, country, visa]);
  if (error) return <div className="banner">{error}</div>;
  return (
    <div className="grid charts">
      <div className="card">
        <h1>پایگاه دانش ویزا</h1>
        <p className="muted">هر مورد بدون منبع صفحه عمومی با برچسب نمونه/نیاز به تأیید مشخص شده است.</p>
        <div className="chips">
          <button className={`chip ${country === "all" ? "on" : ""}`} onClick={() => setCountry("all")}>همه کشورها</button>
          {COUNTRIES.map((item) => <button key={item.id} className={`chip ${country === item.id ? "on" : ""}`} onClick={() => setCountry(item.id)}>{item.label}</button>)}
        </div>
        <div className="chips">
          <button className={`chip ${visa === "all" ? "on" : ""}`} onClick={() => setVisa("all")}>همه خدمات</button>
          {SERVICES.map((item) => <button key={item.id} className={`chip ${visa === item.id ? "on" : ""}`} onClick={() => setVisa(item.id)}>{item.label}</button>)}
        </div>
        {visible.map((article) => (
          <button key={article.id} className={`chip ${current?.id === article.id ? "on" : ""}`} style={{ margin: 4 }} onClick={() => setCurrent(article)}>
            {article.title}
          </button>
        ))}
      </div>
      {current ? (
        <div className="card grid">
          <input className="search" value={current.title} onChange={(e) => setCurrent({ ...current, title: e.target.value })} />
          <p className="muted">{labelOf(COUNTRIES, current.country)} · {labelOf(SERVICES, current.visa_type)} {current.sourced ? "منبع‌دار" : "نمونه/نیاز به تأیید"}</p>
          {current.source_url ? <a href={current.source_url} target="_blank" rel="noreferrer">{current.source_url}</a> : null}
          <label className="muted">شرایط</label>
          <textarea rows={4} value={current.requirements ?? ""} onChange={(e) => setCurrent({ ...current, requirements: e.target.value })} />
          <label className="muted">مدارک</label>
          <textarea rows={3} value={current.documents ?? ""} onChange={(e) => setCurrent({ ...current, documents: e.target.value })} />
          <label className="muted">زمان‌بندی</label>
          <textarea rows={2} value={current.timeline ?? ""} onChange={(e) => setCurrent({ ...current, timeline: e.target.value })} />
          <label className="muted">هزینه</label>
          <textarea rows={2} value={current.fees ?? ""} onChange={(e) => setCurrent({ ...current, fees: e.target.value })} />
          <h3>پرسش‌های متداول</h3>
          {faqsOf(current).length ? faqsOf(current).map((item) => (
            <details key={item.q} className="card" style={{ borderRadius: 16 }}>
              <summary><strong>{item.q}</strong></summary>
              <p>{item.a}</p>
            </details>
          )) : <p className="muted">پرسش متداولی ثبت نشده است.</p>}
          <button className="btn" onClick={async () => { await api("/api/kb", { method: "PATCH", body: JSON.stringify(current) }); await load(); }}>ذخیره مقاله</button>
        </div>
      ) : null}
    </div>
  );
}
