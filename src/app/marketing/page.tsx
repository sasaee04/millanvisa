"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { SERVICES, SOURCES, labelOf } from "@/lib/catalog";
import { faWord, formatEuro, formatJalali, toFaDigits } from "@/lib/format";
import { PageHeader, SkeletonBlock, StatCard } from "@/components/ui";

type Hub = {
  campaigns: { id: string; name: string; channel: string; utm_campaign: string | null; status: string; spend_eur: number; is_sample: boolean }[];
  posts: { id: string; channel: string; title: string; body: string; scheduled_at: string | null; status: string; is_sample: boolean }[];
  roi: { campaign: string; source: string; leads: number; revenue: number }[];
  optOuts: { phone: string; reason: string | null }[];
  ga4: { mode: string; note: string; sessions: number; users: number; conversions: number; sources: { source: string; sessions: number; conversions: number }[] };
  ads: { mode: string; note: string; campaigns: { name: string; clicks: number; cost: number; conversions: number }[] };
  integrations: { id: string; label: string; mode: string; note: string; secrets: string[] }[];
};

export default function MarketingPage() {
  const [hub, setHub] = useState<Hub | null>(null);
  const [channels, setChannels] = useState<string[]>(["instagram", "telegram"]);
  const [services, setServices] = useState<string[]>(["financial"]);
  const [text, setText] = useState("");
  const [caption, setCaption] = useState("");
  const [strategy, setStrategy] = useState("");
  const [utm, setUtm] = useState("https://milan-visa.com/?utm_source=instagram&utm_medium=social&utm_campaign=spain-financial-1405");
  const [sms, setSms] = useState("میلان ویزا: مشاوره رایگان حضوری در دفتر ونک. صدور ویزا تضمین نمی‌شود.");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setHub(await api<Hub>("/api/hub"));
  }
  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function toggle(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function run(skill: "marketing-content-calendar" | "lead-finding") {
    setBusy(true);
    setError("");
    const extra = `بازه: هفته آینده. کانال‌ها: ${channels.join("، ")}. خدمات اولویت‌دار: ${services.join("، ")}. ظرفیت مشاوران هفته‌ای ۱۵ جلسه. بودجه تبلیغات اعلام نشده.`;
    try {
      const result = await api<{ text: string }>("/api/ai/skill", { method: "POST", body: JSON.stringify({ skill, extra }) });
      setText(result.text);
      await api("/api/ai/save", { method: "POST", body: JSON.stringify({ skill, text: result.text, title: skill === "lead-finding" ? "برنامه سرنخ‌یابی" : "تقویم محتوای هفته" }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "پیش‌نویس ساخته نشد");
    } finally {
      setBusy(false);
    }
  }

  if (!hub) return <SkeletonBlock rows={5} />;

  return (
    <div className="grid">
      <PageHeader title="موتور رشد و بازاریابی" description="کمپین، محتوا، پیامک، سئو، GA4، Ads و انتساب درآمد. هر اتصال بدون کلید در حالت نمایشی کار می‌کند و عدد ساختگی نشان داده نمی‌شود." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid kpis">
        <div className="kpi-tile"><span>جلسه GA4{hub.ga4.mode === "live" ? "" : " · نمونه"}</span><strong>{toFaDigits(hub.ga4.sessions)}</strong></div>
        <div className="kpi-tile"><span>کاربر GA4{hub.ga4.mode === "live" ? "" : " · نمونه"}</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(hub.ga4.users)}</strong></div>
        <div className="kpi-tile"><span>تبدیل GA4{hub.ga4.mode === "live" ? "" : " · نمونه"}</span><strong style={{ color: "var(--ok)" }}>{toFaDigits(hub.ga4.conversions)}</strong></div>
        <div className="kpi-tile"><span>کمپین ثبت‌شده</span><strong>{toFaDigits(hub.campaigns.length)}</strong></div>
      </div>
      <div className="grid kpis">
        {hub.integrations.map((item) => (
          <div key={item.id} className="card stat-card">
            <div className="stat-top">
              <strong>{item.label}</strong>
              <span className={`pill ${item.mode === "live" ? "ok" : "warn"}`}>{item.mode === "live" ? "زنده" : "نمایشی"}</span>
            </div>
            <div className="muted">{item.note}</div>
            {item.mode !== "live" ? <div className="muted">کلید لازم: {item.secrets.join("، ")}</div> : null}
          </div>
        ))}
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>Google Analytics 4 · {hub.ga4.mode === "live" ? "زنده" : "نمونه"}</h3>
          <p className="muted">{hub.ga4.note}</p>
          <p>جلسه {toFaDigits(hub.ga4.sessions)} · کاربر {toFaDigits(hub.ga4.users)} · تبدیل {toFaDigits(hub.ga4.conversions)}</p>
          {hub.ga4.sources.map((row) => (
            <div key={row.source}>{row.source.replace("instagram", "اینستاگرام").replace("telegram", "تلگرام").replace("google", "گوگل").replace("organic", "ارگانیک").replace("social", "شبکه اجتماعی").replace("cpc", "تبلیغ").replace("direct", "مستقیم")}: {toFaDigits(row.sessions)} جلسه · {toFaDigits(row.conversions)} تبدیل</div>
          ))}
        </div>
        <div className="card">
          <h3>Google Ads · {hub.ads.mode === "live" ? "زنده" : "نمونه"}</h3>
          <p className="muted">{hub.ads.note}</p>
          {hub.ads.campaigns.map((row) => (
            <div key={row.name}>{row.name}: {toFaDigits(row.clicks)} کلیک · هزینه {toFaDigits(row.cost)} · تبدیل {toFaDigits(row.conversions)}</div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>انتساب سرنخ تا درآمد</h3>
        {hub.roi.map((row) => (
          <div key={`${row.campaign}-${row.source}`}>{row.campaign} · {row.source === "website" ? "وب‌سایت" : labelOf(SOURCES, row.source)} · {toFaDigits(row.leads)} سرنخ · {formatEuro(row.revenue)}</div>
        ))}
      </div>
      <div className="grid charts">
        <div className="card">
          <h3>تقویم محتوا</h3>
          {hub.posts.map((post) => (
            <div key={post.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{post.title}</strong> {post.is_sample ? <span className="sample">نمونه</span> : null}
              <div className="muted">{faWord(post.channel)} · {faWord(post.status)} · {formatJalali(post.scheduled_at, true)}</div>
              <p>{post.body}</p>
              <button className="btn secondary" onClick={async () => { const result = await api<{ detail: string }>("/api/hub", { method: "POST", body: JSON.stringify({ action: "publish", id: post.id, confirm: true }) }); setNotice(result.detail); await load(); }}>{post.status === "queued" ? "در صف انتشار" : "تأیید انتشار"}</button>
              {notice ? <div className="muted">{notice}</div> : null}
            </div>
          ))}
        </div>
        <div className="card">
          <h3>کمپین‌ها</h3>
          {hub.campaigns.map((row) => (
            <div key={row.id}>{row.name} · {faWord(row.channel)} · {faWord(row.status)} · هزینه نمونه {formatEuro(row.spend_eur)}</div>
          ))}
          <h3>انصراف پیامک</h3>
          {hub.optOuts.map((row) => <div key={row.phone}>{toFaDigits(row.phone)} · {row.reason}</div>)}
        </div>
      </div>
      <div className="card">
        <h3>پیامک گروهی</h3>
        <textarea rows={3} value={sms} onChange={(e) => setSms(e.target.value)} />
        <button className="btn" style={{ marginTop: 8 }} onClick={async () => { const result = await api<{ count: number; mode: string }>("/api/hub", { method: "POST", body: JSON.stringify({ action: "sms_campaign", body: sms, confirm: true }) }); setError(`${toFaDigits(result.count)} پیام در حالت ${result.mode === "live" ? "زنده" : "نمایشی"} پردازش شد`); }}>تأیید ارسال به سرنخ‌های غیرمنصرف</button>
      </div>
      <div className="card">
        <h3>سازنده UTM</h3>
        <input className="search" value={utm} onChange={(e) => setUtm(e.target.value)} />
        <button className="btn secondary" style={{ marginTop: 8 }} onClick={() => navigator.clipboard.writeText(utm)}>کپی پیوند</button>
      </div>
      <div className="card">
        <div className="muted">کانال تقویم هوشمند</div>
        <div className="chips">
          {[["instagram", "اینستاگرام"], ["telegram", "تلگرام"], ["bale", "بله"], ["eitaa", "ایتا"], ["rubika", "روبیکا"], ["aparat", "آپارات"], ["linkedin", "لینکدین"], ["facebook", "فیسبوک"], ["email", "ایمیل"], ["site", "سایت"]].map(([id, label]) => (
            <button key={id} className={`chip ${channels.includes(id) ? "on" : ""}`} onClick={() => toggle(channels, id, setChannels)}>{label}</button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 10 }}>
          {SERVICES.map((item) => (
            <button key={item.id} className={`chip ${services.includes(item.id) ? "on" : ""}`} onClick={() => toggle(services, item.id, setServices)}>{item.label}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <button className="btn" disabled={busy} onClick={() => run("marketing-content-calendar")}>تقویم محتوای هفته</button>
          <button className="btn secondary" disabled={busy} onClick={() => run("lead-finding")}>برنامه پیدا کردن سرنخ</button>
          <button className="btn secondary" onClick={async () => { try { const result = await api<{ text: string }>("/api/hub", { method: "POST", body: JSON.stringify({ action: "caption", topic: "اقامت تمکن مالی اسپانیا" }) }); setCaption(result.text); } catch (err) { setError(err instanceof Error ? err.message : "کپشن ساخته نشد"); } }}>کپشن و ریلز اینستاگرام</button>
          <button className="btn secondary" onClick={async () => { try { const result = await api<{ text: string }>("/api/hub", { method: "POST", body: JSON.stringify({ action: "strategist" }) }); setStrategy(result.text); } catch (err) { setError(err instanceof Error ? err.message : "استراتژی ساخته نشد"); } }}>استراتژیست هفته</button>
        </div>
      </div>
      {text ? <div className="card"><h3>خروجی مهارت</h3><textarea className="ai-out" rows={12} value={text} onChange={(e) => setText(e.target.value)} /></div> : null}
      {caption ? <div className="card"><h3>کپشن، هشتگ و ریلز</h3><textarea className="ai-out" rows={10} value={caption} onChange={(e) => setCaption(e.target.value)} /></div> : null}
      {strategy ? <div className="card"><h3>اقدام‌های پیشنهادی هفته</h3><textarea className="ai-out" rows={10} value={strategy} onChange={(e) => setStrategy(e.target.value)} /></div> : null}
    </div>
  );
}
