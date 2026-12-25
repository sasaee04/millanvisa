"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PublicShell } from "@/components/ui";

type Faq = { id: string; question: string; answer: string; country: string; sample: boolean };

export default function FaqPage() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    api<{ faqs: Faq[] }>("/api/public/site?view=faq").then((data) => {
      setFaqs(data.faqs);
      setOpen(data.faqs[0]?.id ?? null);
    }).catch((err) => setError(err.message));
  }, []);
  const countries = useMemo(() => [...new Set(faqs.map((item) => item.country).filter(Boolean))], [faqs]);
  const visible = faqs.filter((item) => {
    const needle = query.trim();
    const matchesQuery = !needle || `${item.question} ${item.answer}`.includes(needle);
    return matchesQuery && (country === "all" || item.country === country);
  });
  return (
    <PublicShell kicker="پاسخ از دانش ثبت‌شده" title="پرسش‌های متداول" description="پاسخ‌ها از پایگاه دانش خوانده می‌شود. مورد بدون منبع با برچسب نمونه مشخص است.">
      {error ? <div className="banner">{error}</div> : null}
      <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو در پرسش‌ها" style={{ width: "100%", maxWidth: 560, margin: "0 auto", display: "block", borderRadius: 16, padding: "14px 16px" }} />
      <div className="chips" style={{ justifyContent: "center" }}>
        <button className={`chip ${country === "all" ? "on" : ""}`} onClick={() => setCountry("all")}>همه پرسش‌ها</button>
        {countries.map((item) => (
          <button key={item} className={`chip ${country === item ? "on" : ""}`} onClick={() => setCountry(item)}>{item}</button>
        ))}
      </div>
      {visible.length === 0 ? <EmptyState title="پرسشی با این فیلتر نیست" /> : null}
      <div className="grid" style={{ gap: 12, maxWidth: 760, margin: "0 auto", width: "100%" }}>
        {visible.map((item) => {
          const expanded = open === item.id;
          return (
            <div key={item.id} className="card" style={{ borderRadius: 16 }}>
              <button type="button" onClick={() => setOpen(expanded ? null : item.id)} style={{ width: "100%", border: 0, background: "transparent", display: "flex", justifyContent: "space-between", gap: 12, textAlign: "right", padding: 0, color: "inherit" }}>
                <strong>{item.question}</strong>
                <span style={{ color: expanded ? "var(--brand)" : "var(--muted)", fontWeight: 700 }}>{expanded ? "−" : "+"}</span>
              </button>
              {expanded ? (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                  <p style={{ margin: 0, lineHeight: 1.9 }}>{item.answer}</p>
                  <div className="muted">{item.country}</div>
                  {item.sample ? <span className="sample">نمونه/نیاز به تأیید</span> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </PublicShell>
  );
}
