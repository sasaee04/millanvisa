"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, SOURCES, STAGES, labelOf } from "@/lib/catalog";
import { formatJalali, toFaDigits } from "@/lib/format";
import type { Lead } from "@/lib/types";
import { Drawer, PageHeader, SkeletonBlock, StatusPill, TableFrame, usePaged } from "@/components/ui";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<Lead | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [filters, setFilters] = useState<{ id: string; name: string; query: { country?: string; heat?: string; staleDays?: number } | string }[]>([]);
  const [saved, setSaved] = useState<{ country?: string; heat?: string; staleDays?: number } | null>(null);

  useEffect(() => {
    api<{ leads: Lead[] }>("/api/leads")
      .then((data) => setLeads(data.leads))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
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
  const paged = usePaged(filtered, 12);
  const columns = [
    ["code", "شناسه"],
    ["name", "نام"],
    ["source", "منبع"],
    ["service", "خدمت"],
    ["stage", "مرحله"],
    ["score", "امتیاز"],
    ["created", "ثبت"],
  ] as const;

  function heatTone(heat: string | null) {
    if (heat === "hot") return "hot" as const;
    if (heat === "warm") return "warn" as const;
    return "info" as const;
  }

  return (
    <div>
      <PageHeader
        title="سرنخ‌ها"
        description="جستجو، فیلتر ذخیره‌شده، برچسب و خروجی CSV."
        actions={<a className="btn secondary" href="/api/export">خروجی CSV</a>}
      />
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
        <div className="chips column-toggles" style={{ marginTop: 10 }}>
          {columns.map(([key, label]) => (
            <button key={key} className={`chip ${hidden.includes(key) ? "" : "on"}`} onClick={() => setHidden((prev) => prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key])}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {loading ? <SkeletonBlock rows={5} /> : null}
      <div className="lead-cards">
        {paged.slice.map((lead) => (
          <button key={lead.id} className="card" onClick={() => setPreview(lead)} style={{ textAlign: "right" }}>
            <strong>{lead.full_name}</strong> {lead.is_sample ? <span className="sample">نمونه</span> : null}
            <div className="muted">
              {toFaDigits(lead.code)} · {labelOf(STAGES, lead.stage)} · {labelOf(SOURCES, lead.source)}
            </div>
            <div className="muted">
              {labelOf(SERVICES, lead.service)} {lead.country ? `· ${labelOf(COUNTRIES, lead.country)}` : ""}
            </div>
          </button>
        ))}
      </div>
      {!loading ? (
        <TableFrame total={paged.total} page={paged.page} pageSize={paged.pageSize} onPage={paged.setPage} empty={filtered.length === 0}>
          <table className="table">
            <thead>
              <tr>
                {hidden.includes("code") ? null : <th>شناسه</th>}
                {hidden.includes("name") ? null : <th>نام</th>}
                {hidden.includes("source") ? null : <th>منبع</th>}
                {hidden.includes("service") ? null : <th>خدمت</th>}
                {hidden.includes("stage") ? null : <th>مرحله</th>}
                {hidden.includes("score") ? null : <th>امتیاز</th>}
                {hidden.includes("created") ? null : <th>ثبت</th>}
              </tr>
            </thead>
            <tbody>
              {paged.slice.map((lead) => (
                <tr key={lead.id} onClick={() => setPreview(lead)} style={{ cursor: "pointer" }}>
                  {hidden.includes("code") ? null : <td>{toFaDigits(lead.code)}</td>}
                  {hidden.includes("name") ? null : (
                    <td>
                      <Link href={`/leads/${lead.id}`} onClick={(event) => event.stopPropagation()}>{lead.full_name}</Link> {lead.is_sample ? <span className="sample">نمونه</span> : null}
                    </td>
                  )}
                  {hidden.includes("source") ? null : <td>{labelOf(SOURCES, lead.source)}</td>}
                  {hidden.includes("service") ? null : (
                    <td>
                      {labelOf(SERVICES, lead.service)} {lead.country ? `· ${labelOf(COUNTRIES, lead.country)}` : ""}
                    </td>
                  )}
                  {hidden.includes("stage") ? null : <td><StatusPill tone={heatTone(lead.heat)}>{labelOf(STAGES, lead.stage)}</StatusPill></td>}
                  {hidden.includes("score") ? null : <td>{lead.score == null ? "—" : toFaDigits(lead.score)}</td>}
                  {hidden.includes("created") ? null : <td>{formatJalali(lead.created_at)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      ) : null}
      {preview ? (
        <Drawer title={preview.full_name} onClose={() => setPreview(null)}>
          <div className="grid">
            {preview.is_sample ? <span className="sample">نمونه</span> : null}
            <div>شناسه: {toFaDigits(preview.code)}</div>
            <div>مرحله: {labelOf(STAGES, preview.stage)}</div>
            <div>منبع: {labelOf(SOURCES, preview.source)}</div>
            <div>خدمت: {labelOf(SERVICES, preview.service)}</div>
            <div>کشور: {labelOf(COUNTRIES, preview.country)}</div>
            <div>تلفن: {preview.phone ? toFaDigits(preview.phone) : "—"}</div>
            <div>اقدام بعدی: {preview.next_action ?? "—"}</div>
            <Link className="btn" href={`/leads/${preview.id}`}>باز کردن پرونده کامل</Link>
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}
