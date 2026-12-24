"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, SOURCES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { Lead } from "@/lib/types";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<{ id: string; name: string; query: { country?: string; heat?: string; staleDays?: number } | string }[]>([]);
  const [saved, setSaved] = useState<{ country?: string; heat?: string; staleDays?: number } | null>(null);

  useEffect(() => {
    api<{ leads: Lead[] }>("/api/leads")
      .then((data) => setLeads(data.leads))
      .catch((err) => setError(err.message));
    api<{ filters: typeof filters }>("/api/os?view=crm").then((data) => setFilters(data.filters)).catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    return leads.filter((lead) => {
      const hay = `${lead.full_name} ${lead.phone ?? ""} ${lead.code} ${lead.tags ?? ""}`.includes(q);
      const query = saved;
      const countryOk = !query?.country || lead.country === query.country;
      const heatOk = !query?.heat || lead.heat === query.heat;
      const staleOk = !query?.staleDays || (lead.last_touch_at ? Date.now() - new Date(lead.last_touch_at).getTime() > query.staleDays * 86400000 : true);
      return hay && (!stage || lead.stage === stage) && countryOk && heatOk && staleOk;
    });
  }, [leads, q, stage, saved]);

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>سرنخ‌ها</h1>
          <p className="muted">جستجو، فیلتر ذخیره‌شده، برچسب و خروجی CSV.</p>
        </div>
        <a className="btn secondary" href="/api/export">خروجی CSV</a>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card" style={{ marginBottom: 12 }}>
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام، تلفن یا شناسه" />
        <div className="chips" style={{ marginTop: 10 }}>
          {filters.map((filter) => {
            const query = typeof filter.query === "string" ? JSON.parse(filter.query) : filter.query;
            return (
              <button key={filter.id} className="chip" onClick={() => setSaved(query)}>
                {filter.name}
              </button>
            );
          })}
          <button className="chip" onClick={() => setSaved(null)}>پاک کردن فیلتر ذخیره‌شده</button>
        </div>
        <div className="chips" style={{ marginTop: 10 }}>
          <button className={`chip ${stage === "" ? "on" : ""}`} onClick={() => setStage("")}>
            همه
          </button>
          {STAGES.map((item) => (
            <button key={item.id} className={`chip ${stage === item.id ? "on" : ""}`} onClick={() => setStage(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="lead-cards">
        {filtered.map((lead) => (
          <Link key={lead.id} href={`/leads/${lead.id}`} className="card">
            <strong>{lead.full_name}</strong> {lead.is_sample ? <span className="sample">نمونه</span> : null}
            <div className="muted">
              {toFaDigits(lead.code)} · {labelOf(STAGES, lead.stage)} · {labelOf(SOURCES, lead.source)}
            </div>
            <div className="muted">
              {labelOf(SERVICES, lead.service)} {lead.country ? `· ${labelOf(COUNTRIES, lead.country)}` : ""}
            </div>
          </Link>
        ))}
      </div>
      <div className="card table-wrap leads-table">
        <table className="table">
          <thead>
            <tr>
              <th>شناسه</th>
              <th>نام</th>
              <th>منبع</th>
              <th>خدمت</th>
              <th>مرحله</th>
              <th>امتیاز</th>
              <th>ثبت</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lead) => (
              <tr key={lead.id}>
                <td>{toFaDigits(lead.code)}</td>
                <td>
                  <Link href={`/leads/${lead.id}`}>{lead.full_name}</Link> {lead.is_sample ? <span className="sample">نمونه</span> : null}
                </td>
                <td>{labelOf(SOURCES, lead.source)}</td>
                <td>
                  {labelOf(SERVICES, lead.service)} {lead.country ? `· ${labelOf(COUNTRIES, lead.country)}` : ""}
                </td>
                <td>{labelOf(STAGES, lead.stage)}</td>
                <td>{lead.score == null ? "—" : toFaDigits(lead.score)}</td>
                <td>{formatJalali(lead.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
