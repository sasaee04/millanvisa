"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { SERVICES } from "@/lib/catalog";
import { formatJalali } from "@/lib/format";

type Plan = { id: string; title: string; output_text: string; is_sample: boolean; created_at: string };

export default function MarketingPage() {
  const [channels, setChannels] = useState<string[]>(["instagram", "telegram"]);
  const [services, setServices] = useState<string[]>(["financial"]);
  const [text, setText] = useState("");
  const [finding, setFinding] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ plans: Plan[] }>("/api/marketing").then((data) => setPlans(data.plans)).catch((err) => setError(err.message));
  }, []);

  function toggle(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function run(skill: "marketing-content-calendar" | "lead-finding") {
    setBusy(true);
    setError("");
    const extra = `بازه: هفته آینده. کانال‌ها: ${channels.join("، ")}. خدمات اولویت‌دار: ${services.join("، ")}. ظرفیت مشاوران هفته‌ای ۱۵ جلسه. بودجه تبلیغات اعلام نشده.`;
    try {
      const result = await api<{ text: string }>("/api/ai/skill", {
        method: "POST",
        body: JSON.stringify({ skill, extra }),
      });
      if (skill === "marketing-content-calendar") setText(result.text);
      else setFinding(result.text);
      await api("/api/ai/save", {
        method: "POST",
        body: JSON.stringify({ skill, text: result.text, title: skill === "lead-finding" ? "برنامه سرنخ‌یابی" : "تقویم محتوای هفته" }),
      });
      const data = await api<{ plans: Plan[] }>("/api/marketing");
      setPlans(data.plans);
    } catch (err) {
      setError(err instanceof Error ? err.message : "پیش‌نویس ساخته نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>بازاریابی</h1>
          <p className="muted">تقویم هفتگی اینستاگرام و تلگرام و برنامه پیدا کردن سرنخ، با یک کلیک.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card">
        <div className="muted">کانال</div>
        <div className="chips">
          {[
            ["instagram", "اینستاگرام"],
            ["telegram", "تلگرام"],
            ["site", "سایت"],
          ].map(([id, label]) => (
            <button key={id} className={`chip ${channels.includes(id) ? "on" : ""}`} onClick={() => toggle(channels, id, setChannels)}>
              {label}
            </button>
          ))}
        </div>
        <div className="muted" style={{ marginTop: 10 }}>
          خدمات
        </div>
        <div className="chips">
          {SERVICES.map((item) => (
            <button key={item.id} className={`chip ${services.includes(item.id) ? "on" : ""}`} onClick={() => toggle(services, item.id, setServices)}>
              {item.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="btn" disabled={busy} onClick={() => run("marketing-content-calendar")}>
            تقویم محتوای هفته
          </button>
          <button className="btn secondary" disabled={busy} onClick={() => run("lead-finding")}>
            برنامه پیدا کردن سرنخ
          </button>
        </div>
      </div>
      {text ? (
        <div className="card">
          <h3>تقویم و پست‌ها</h3>
          <textarea className="ai-out" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn secondary" onClick={() => navigator.clipboard.writeText(text)}>
            کپی
          </button>
        </div>
      ) : null}
      {finding ? (
        <div className="card">
          <h3>برنامه سرنخ‌یابی</h3>
          <textarea className="ai-out" rows={12} value={finding} onChange={(e) => setFinding(e.target.value)} />
        </div>
      ) : null}
      <div className="card">
        <h3>پیش‌نویس‌های ذخیره‌شده</h3>
        {plans.map((plan) => (
          <details key={plan.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <summary>
              {plan.title} {plan.is_sample ? <span className="sample">نمونه</span> : null} · {formatJalali(plan.created_at, true)}
            </summary>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{plan.output_text}</pre>
          </details>
        ))}
      </div>
    </div>
  );
}
