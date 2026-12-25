"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PublicShell } from "@/components/ui";

type Country = {
  id: string;
  label: string;
  services: string[];
  articles: { id: string; title: string; requirements: string | null; documents: string | null; timeline: string | null; fees: string | null; sourced: boolean; is_sample: boolean }[];
};

export default function CountriesPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ countries: Country[] }>("/api/public/site?view=countries").then((data) => setCountries(data.countries)).catch((err) => setError(err.message));
  }, []);
  return (
    <PublicShell kicker="میلان ویزا · کشورها" title="راهنمای کشورها" description="خدمات و مقاله‌ها از کاتالوگ و دانش ثبت‌شده خوانده می‌شود.">
      {error ? <div className="banner">{error}</div> : null}
      {countries.map((country) => (
        <section key={country.id} className="card">
          <h2 style={{ marginTop: 0 }}>{country.label}</h2>
          <p className="muted">{country.services.length ? country.services.join("، ") : "خدمت ثبت‌شده‌ای برای این کشور نیست."}</p>
          {country.articles.length === 0 ? <EmptyState title="مقاله دانش برای این کشور نیست" /> : null}
          {country.articles.map((article) => (
            <div key={article.id} style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}>
              <strong>{article.title}</strong>
              {article.is_sample || !article.sourced ? <span className="sample">نمونه/نیاز به تأیید</span> : null}
              <p className="muted">{article.requirements || "شرایط ثبت نشده"}</p>
              <p>{article.documents || ""}</p>
            </div>
          ))}
        </section>
      ))}
    </PublicShell>
  );
}
