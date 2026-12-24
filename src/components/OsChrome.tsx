"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/client";

const LINKS = [
  { href: "/today", label: "کار امروز" },
  { href: "/processes", label: "فرایندها" },
  { href: "/approvals", label: "صف تأیید" },
  { href: "/catalog", label: "کاتالوگ خدمات" },
  { href: "/pipeline", label: "قیف فروش" },
  { href: "/portals", label: "پرتال" },
  { href: "/leads", label: "سرنخ‌ها" },
  { href: "/contacts", label: "مخاطبان" },
  { href: "/tasks", label: "وظایف" },
  { href: "/booking", label: "رزرو مشاوره" },
  { href: "/inbox", label: "صندوق پیام" },
  { href: "/kb", label: "دانش ویزا" },
  { href: "/reports", label: "گزارش‌ها" },
  { href: "/finance", label: "مالی" },
  { href: "/automation", label: "اتوماسیون" },
  { href: "/marketing", label: "بازاریابی" },
  { href: "/seo", label: "سئو" },
  { href: "/intake", label: "جذب سرنخ" },
];

export function OsChrome() {
  const router = useRouter();
  const pathname = usePathname();
  const [palette, setPalette] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ leads?: { id: string; full_name: string }[]; cases?: { id: string; title: string }[] }>({});
  const [messages, setMessages] = useState<{ role: "user" | "model"; text: string }[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState("viewer");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
      if (event.key === "Escape") {
        setPalette(false);
        setAssistant(false);
      }
    };
    window.addEventListener("keydown", onKey);
    api<{ staff: { role?: string } }>("/api/me").then((data) => setRole(data.staff.role ?? "viewer")).catch(() => setRole("viewer"));
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!q.trim()) return;
    const timer = setTimeout(() => {
      api<typeof hits>(`/api/os?view=search&q=${encodeURIComponent(q)}`).then(setHits).catch(() => undefined);
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const filtered = useMemo(() => LINKS.filter((item) => item.label.includes(q) || !q), [q]);

  async function ask(text: string) {
    const next = [...messages, { role: "user" as const, text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const result = await api<{ text: string; actions?: string[] }>("/api/assistant", {
        method: "POST",
        body: JSON.stringify({ messages: next }),
      });
      const extra = result.actions?.length ? `\n\nاقدام‌ها: ${result.actions.join(" · ")}` : "";
      setMessages([...next, { role: "model", text: result.text + extra }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "دستیار پاسخ نداد");
    } finally {
      setBusy(false);
    }
  }

  if (pathname.startsWith("/p/") || pathname === "/book" || pathname === "/apply" || pathname === "/track" || pathname.startsWith("/pay/") || pathname.startsWith("/finance/invoices/") || pathname.startsWith("/finance/receipts/")) return null;

  return (
    <>
      {role !== "viewer" ? <button className="assistant-fab" onClick={() => setAssistant(true)}>
        دستیار
      </button> : null}
      {palette ? (
        <div className="modal-back" onClick={() => setPalette(false)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <input className="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو یا رفتن به صفحه — Ctrl+K" />
            <div className="grid" style={{ marginTop: 10 }}>
              {filtered.map((item) => (
                <button
                  key={item.href}
                  className="btn secondary"
                  onClick={() => {
                    setPalette(false);
                    router.push(item.href);
                  }}
                >
                  {item.label}
                </button>
              ))}
              {(hits.leads ?? []).map((lead) => (
                <button key={lead.id} className="btn ghost" onClick={() => { setPalette(false); router.push(`/leads/${lead.id}`); }}>
                  سرنخ: {lead.full_name}
                </button>
              ))}
              {(hits.cases ?? []).map((item) => (
                <button key={item.id} className="btn ghost" onClick={() => { setPalette(false); router.push(`/cases/${item.id}`); }}>
                  پرونده: {item.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {assistant ? (
        <aside className="assistant-panel card">
          <div className="topbar">
            <strong>دستیار میلان ویزا</strong>
            <button className="btn secondary" onClick={() => setAssistant(false)}>بستن</button>
          </div>
          <p className="muted">پیش از ارسال به دستیار، شماره تلفن، ایمیل، شماره پاسپورت یا کد ملی و نشانی دقیق پوشانده می‌شود.</p>
          <div className="chips">
            {["امروز چه کسانی را باید صدا کنم؟", "برای سرنخ‌های ساکت اسپانیا پیگیری بساز", "کدام کمپین سرنخ بهتری آورده؟"].map((text) => (
              <button key={text} className="chip" onClick={() => ask(text)}>{text}</button>
            ))}
          </div>
          <div className="assistant-log">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "bubble user" : "bubble"}>
                {message.text}
              </div>
            ))}
            {busy ? <p className="muted">در حال انجام کار...</p> : null}
            {error ? <p style={{ color: "var(--hot)" }}>{error}</p> : null}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) ask(draft.trim());
            }}
          >
            <textarea rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="مثلاً پرونده فاطمه نوری را خلاصه کن" />
            <button className="btn" disabled={busy || !draft.trim()} style={{ marginTop: 8 }}>ارسال</button>
          </form>
        </aside>
      ) : null}
    </>
  );
}
