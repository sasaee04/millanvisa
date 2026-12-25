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
  { href: "/admin", label: "پنل مدیریت" },
  { href: "/notifications", label: "اعلان‌ها" },
  { href: "/assistant", label: "دستیار" },
  { href: "/tickets", label: "تیکت‌ها" },
  { href: "/assessment", label: "ارزیابی" },
  { href: "/currency", label: "ماشین‌حساب ارز" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/countries", label: "کشورها" },
  { href: "/pricing", label: "هزینه‌ها" },
  { href: "/contact", label: "تماس" },
  { href: "/faq", label: "پرسش‌ها" },
];

export function OsChrome() {
  const router = useRouter();
  const pathname = usePathname();
  const [palette, setPalette] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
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
    const open = () => setPalette(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mv-open-palette", open);
    const publicPage = pathname.startsWith("/p/") || pathname.startsWith("/pay/") || pathname.startsWith("/blog/") || pathname.startsWith("/assessment/") || pathname === "/me" || pathname.startsWith("/me/") || ["/", "/login", "/register", "/forgot", "/book", "/apply", "/track", "/welcome", "/contact", "/testimonials", "/pricing", "/countries", "/assessment", "/feedback", "/faq"].includes(pathname);
    if (!publicPage) {
      api<{ staff: { role?: string } }>("/api/me").then((data) => setRole(data.staff.role ?? "viewer")).catch(() => setRole("viewer"));
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mv-open-palette", open);
    };
  }, [pathname]);

  useEffect(() => {
    if (!q.trim()) return;
    const timer = setTimeout(() => {
      api<typeof hits>(`/api/os?view=search&q=${encodeURIComponent(q)}`).then(setHits).catch(() => undefined);
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const filtered = useMemo(() => LINKS.filter((item) => item.label.includes(q) || !q), [q]);
  const items = useMemo(() => {
    const pages = filtered.map((item) => ({ key: item.href, label: item.label, href: item.href }));
    const leads = (hits.leads ?? []).map((lead) => ({ key: `lead-${lead.id}`, label: `سرنخ: ${lead.full_name}`, href: `/leads/${lead.id}` }));
    const cases = (hits.cases ?? []).map((item) => ({ key: `case-${item.id}`, label: `پرونده: ${item.title}`, href: `/cases/${item.id}` }));
    return [...pages, ...leads, ...cases];
  }, [filtered, hits]);

  useEffect(() => {
    setActive(0);
  }, [q, palette]);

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

  if (pathname.startsWith("/p/") || pathname.startsWith("/pay/") || pathname.startsWith("/finance/invoices/") || pathname.startsWith("/finance/receipts/") || pathname.startsWith("/blog/") || pathname.startsWith("/assessment/") || pathname === "/me" || pathname.startsWith("/me/") || ["/", "/login", "/register", "/forgot", "/book", "/apply", "/track", "/welcome", "/contact", "/blog", "/testimonials", "/pricing", "/countries", "/assessment", "/feedback", "/faq"].includes(pathname)) return null;

  return (
    <>
      {role !== "viewer" ? <button className="assistant-fab" onClick={() => setAssistant(true)} aria-label="باز کردن دستیار">
        <span aria-hidden="true">🧠</span>
      </button> : null}
      {palette ? (
        <div className="modal-back" onClick={() => setPalette(false)}>
          <div
            className="card modal palette"
            role="dialog"
            aria-modal="true"
            aria-label="جستجوی سراسری"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(items.length - 1, value + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(0, value - 1));
              }
              if (event.key === "Enter" && items[active]) {
                setPalette(false);
                router.push(items[active].href);
              }
            }}
          >
            <input className="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو یا رفتن به صفحه — Ctrl+K" aria-label="عبارت جستجو" />
            <div className="grid" style={{ marginTop: 10 }}>
              {items.map((item, index) => (
                <button
                  key={item.key}
                  className={`palette-item ${index === active ? "active" : ""}`}
                  onClick={() => {
                    setPalette(false);
                    router.push(item.href);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {assistant ? (
        <aside className="assistant-panel card" aria-label="دستیار میلان ویزا">
          <div className="topbar">
            <strong>دستیار عصبی میلان ویزا</strong>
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
            {error ? <p className="field-error">{error}</p> : null}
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
