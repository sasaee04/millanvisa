"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Kanban,
  Users,
  FolderOpen,
  FileSearch,
  Megaphone,
  Shield,
  Settings,
  Plus,
  ClipboardPaste,
  Moon,
  Sun,
  Mic,
  CalendarDays,
  Inbox,
  BookOpen,
  BarChart3,
  ScrollText,
  Workflow,
  ClipboardCheck,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, SOURCES, countriesForService, labelOf } from "@/lib/catalog";
import { toFaDigits } from "@/lib/format";

const FIELD_LABELS: Record<string, string> = {
  full_name: "نام",
  phone: "تلفن",
  email: "ایمیل",
  source: "منبع",
  service: "خدمت",
  country: "کشور",
  age: "سن",
  marital_status: "وضعیت تأهل",
  family_notes: "خانواده",
  occupation: "شغل",
  income_note: "درآمد",
  budget_note: "بودجه",
  travel_history: "سابقه سفر",
  passport_status: "پاسپورت",
  city: "شهر",
  notes: "یادداشت",
};

function displayField(key: string, value: unknown) {
  if (value == null || value === "") return "—";
  if (key === "source") return labelOf(SOURCES, String(value));
  if (key === "service") return labelOf(SERVICES, String(value));
  if (key === "country") return labelOf(COUNTRIES, String(value));
  return toFaDigits(String(value));
}

const NAV = [
  { href: "/", label: "داشبورد", icon: LayoutDashboard, group: "" },
  { href: "/contacts", label: "مخاطبان", icon: Users, group: "CRM" },
  { href: "/leads", label: "سرنخ‌ها", icon: Users, group: "CRM" },
  { href: "/pipeline", label: "قیف فروش / کانبان ۱۰ مرحله‌ای", icon: Kanban, group: "CRM" },
  { href: "/cases", label: "پرونده‌ها", icon: FolderOpen, group: "CRM" },
  { href: "/today", label: "وظایف / کار امروز", icon: Users, group: "CRM" },
  { href: "/tasks", label: "فهرست وظایف", icon: FolderOpen, group: "CRM" },
  { href: "/processes", label: "فرایند سرنخ تا مشتری", icon: Workflow, group: "فرایندها" },
  { href: "/cartable", label: "کارتابل", icon: ClipboardCheck, group: "فرایندها" },
  { href: "/approvals", label: "صف تأیید", icon: ClipboardCheck, group: "فرایندها" },
  { href: "/catalog", label: "کاتالوگ خدمات", icon: BookOpen, group: "فرایندها" },
  { href: "/automation", label: "اتوماسیون / قوانین", icon: Settings, group: "فرایندها" },
  { href: "/booking", label: "رزرو مشاوره", icon: CalendarDays, group: "فرایندها" },
  { href: "/portals", label: "پرتال", icon: BookOpen, group: "فرایندها" },
  { href: "/inbox", label: "صندوق پیام", icon: Inbox, group: "" },
  { href: "/documents", label: "مدارک", icon: FileSearch, group: "" },
  { href: "/finance", label: "مالی", icon: FileSearch, group: "" },
  { href: "/kb", label: "دانش ویزا", icon: BookOpen, group: "" },
  { href: "/reports", label: "گزارش‌ها", icon: BarChart3, group: "" },
  { href: "/audit", label: "تغییرات", icon: ScrollText, group: "" },
  { href: "/intake", label: "جذب سرنخ", icon: ClipboardPaste, group: "" },
  { href: "/marketing", label: "بازاریابی", icon: Megaphone, group: "" },
  { href: "/seo", label: "سئو", icon: FileSearch, group: "" },
  { href: "/privacy", label: "حریم خصوصی", icon: Shield, group: "" },
  { href: "/settings", label: "تنظیمات", icon: Settings, group: "" },
  { href: "/admin", label: "نمای کلی مدیریت", icon: ShieldCheck, group: "پنل مدیریت" },
  { href: "/admin/users", label: "کاربران", icon: Users, group: "پنل مدیریت" },
  { href: "/admin/roles", label: "نقش‌ها و دسترسی‌ها", icon: Shield, group: "پنل مدیریت" },
  { href: "/admin/org", label: "ساختار سازمانی", icon: Users, group: "پنل مدیریت" },
  { href: "/admin/processes", label: "تعریف فرایند", icon: Workflow, group: "پنل مدیریت" },
  { href: "/admin/forms", label: "فرم‌ساز", icon: ClipboardPaste, group: "پنل مدیریت" },
  { href: "/admin/cartable", label: "کارتابل مدیریت", icon: ClipboardCheck, group: "پنل مدیریت" },
  { href: "/admin/cards", label: "شناسنامه و مستندات", icon: BookOpen, group: "پنل مدیریت" },
  { href: "/admin/contracts", label: "قراردادها و سررسیدها", icon: FileSearch, group: "پنل مدیریت" },
  { href: "/admin/reports", label: "گزارش‌ساز", icon: BarChart3, group: "پنل مدیریت" },
  { href: "/admin/settings", label: "تنظیمات سامانه", icon: Settings, group: "پنل مدیریت" },
];

type Me = {
  staff: { name: string; email: string; role?: string; roleLabel?: string; owner?: boolean; adminPanel?: boolean; menus?: string[] };
  gemini: { configured: boolean; model: string; missingMessage: string | null };
};

const ROLE_NAV: Record<string, string[]> = {
  admin: NAV.map((item) => item.href),
  sales_manager: ["/", "/today", "/pipeline", "/leads", "/contacts", "/tasks", "/processes", "/cartable", "/approvals", "/catalog", "/booking", "/portals", "/inbox", "/cases", "/documents", "/finance", "/kb", "/reports", "/audit", "/automation", "/intake", "/privacy", "/settings"],
  consultant: ["/", "/today", "/pipeline", "/leads", "/contacts", "/tasks", "/processes", "/cartable", "/approvals", "/catalog", "/booking", "/portals", "/inbox", "/cases", "/documents", "/kb", "/privacy"],
  accountant: ["/", "/today", "/finance", "/reports", "/privacy", "/settings"],
  marketing: ["/", "/today", "/inbox", "/intake", "/marketing", "/seo", "/kb", "/reports", "/privacy", "/settings"],
  viewer: ["/", "/privacy"],
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [dark, setDark] = useState(false);
  const [quick, setQuick] = useState(false);
  const [paste, setPaste] = useState(false);
  const [roleError, setRoleError] = useState("");
  const [pendingApprovals, setPendingApprovals] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem("mv-theme");
    const preferDark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(preferDark);
    document.documentElement.classList.toggle("dark", preferDark);
    const loadMe = () => {
      api<Me>(`/api/me?fresh=${Date.now()}`).then((data) => {
        setMe(data);
        setRoleError("");
      }).catch((err) => {
        setMe(null);
        setRoleError(err instanceof Error ? err.message : "نقش خوانده نشد");
      });
    };
    loadMe();
    const onShow = () => {
      if (document.visibilityState === "hidden") return;
      loadMe();
    };
    window.addEventListener("focus", onShow);
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onShow);
    api("/api/jobs", { method: "POST" }).catch(() => undefined);
    const loadPending = () => {
      api<{ pending: number }>("/api/agent-actions?count=1").then((data) => setPendingApprovals(data.pending)).catch(() => setPendingApprovals(0));
    };
    loadPending();
    window.addEventListener("mv-approvals-changed", loadPending);
    window.addEventListener("focus", loadPending);
    return () => {
      window.removeEventListener("focus", onShow);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("mv-approvals-changed", loadPending);
      window.removeEventListener("focus", loadPending);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const bare = pathname.startsWith("/p/") || pathname === "/book" || pathname === "/apply" || pathname === "/track" || pathname.startsWith("/pay/") || pathname.startsWith("/finance/invoices/") || pathname.startsWith("/finance/receipts/");
  if (bare) return <>{children}</>;

  const roleReady = Boolean(me?.staff.role);
  const allowed = roleReady ? (me?.staff.menus?.length ? me.staff.menus : (ROLE_NAV[me?.staff.role ?? "viewer"] ?? ROLE_NAV.viewer)) : [];
  const nav = NAV.filter((item) => allowed.includes(item.href) || (item.href === "/admin" && me?.staff.adminPanel));
  const pathAllowed = !roleReady || allowed.some((href) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`))) || (Boolean(me?.staff.adminPanel) && pathname.startsWith("/admin"));

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mv-theme", next ? "dark" : "light");
  }

  return (
    <>
      <div className="mobile-nav">
        {nav.map((item) => (
          <Link key={item.href} href={item.href} className={`chip ${pathname === item.href ? "on" : ""}`}>
            {item.label}{item.href === "/approvals" && pendingApprovals ? ` (${toFaDigits(pendingApprovals)})` : ""}
          </Link>
        ))}
      </div>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <img src="/logo.png" alt="میلان ویزا" />
            <div>
              <strong>میلان ویزا</strong>
              <span>میز کار کارشناسان</span>
            </div>
          </div>
          <nav className="nav">
            {!roleReady ? <div className="nav-group">{roleError || "در حال خواندن نقش..."}</div> : null}
            {nav.map((item, index) => {
              const Icon = item.icon;
              const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const showGroup = Boolean(item.group) && item.group !== nav[index - 1]?.group;
              return (
                <div key={item.href}>
                  {showGroup ? <div className="nav-group">{item.group}</div> : null}
                  <Link href={item.href} className={active ? "active" : ""}>
                    <Icon size={18} />
                    {item.label}
                    {item.href === "/approvals" && pendingApprovals ? <span className="sample nav-badge">{toFaDigits(pendingApprovals)}</span> : null}
                  </Link>
                </div>
              );
            })}
          </nav>
          <div style={{ marginTop: "auto", display: "grid", gap: 8 }}>
            {me?.staff.role && me.staff.role !== "viewer" ? <>
            <button className="btn" onClick={() => setQuick(true)}>
              <Plus size={16} /> سرنخ سریع
            </button>
            <button
              className="btn secondary"
              onClick={() => setPaste(true)}
              style={{ color: "#f8efe6", borderColor: "rgba(255,255,255,.2)" }}
            >
              <ClipboardPaste size={16} /> چسباندن پیام
            </button>
            </> : null}
            <button
              className="btn secondary"
              onClick={toggleTheme}
              style={{ color: "#f8efe6", borderColor: "rgba(255,255,255,.2)" }}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
              {dark ? "حالت روشن" : "حالت تیره"}
            </button>
            <div style={{ color: "#e4cfc0", fontSize: 12, padding: "0 8px" }}>
              {me?.staff.name ?? "کارشناس"} · نقش فعلی: {me?.staff.roleLabel ?? "در حال خواندن"} · Ctrl+K
            </div>
          </div>
        </aside>
        <main className="main fade-in">
          {me?.gemini.missingMessage ? <div className="banner">{me.gemini.missingMessage}</div> : null}
          {!pathAllowed ? (
            <div className="card">
              <h1>این بخش برای نقش {me?.staff.roleLabel} باز نیست</h1>
              <p className="muted">از منو به بخش‌های مجاز بروید.</p>
              <button className="btn" onClick={() => router.push("/")}>بازگشت به داشبورد</button>
            </div>
          ) : null}
          <div className="quick-actions" style={{ gap: 8, justifyContent: "flex-end", marginBottom: 8 }}>
            {me?.staff.role && me.staff.role !== "viewer" ? <>
            <button className="btn" onClick={() => setQuick(true)}>
              <Plus size={16} /> سرنخ
            </button>
            <button className="btn secondary" onClick={() => setPaste(true)}>
              <ClipboardPaste size={16} /> چسباندن
            </button>
            </> : null}
            <button className="btn secondary" onClick={toggleTheme}>
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
          {pathAllowed ? children : null}
        </main>
      </div>
      {quick ? (
        <QuickAdd
          onClose={() => setQuick(false)}
          onCreated={(id) => {
            setQuick(false);
            router.push(`/leads/${id}`);
          }}
        />
      ) : null}
      {paste ? (
        <PasteParse
          onClose={() => setPaste(false)}
          onCreated={(id) => {
            setPaste(false);
            router.push(`/leads/${id}`);
          }}
        />
      ) : null}
    </>
  );
}

function useVoice(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  function start() {
    const Speech = (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition; SpeechRecognition?: new () => SpeechRecognition })
      .SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition }).webkitSpeechRecognition;
    if (!Speech) {
      alert("ورود صوتی در این مرورگر پشتیبانی نمی‌شود.");
      return;
    }
    const rec = new Speech();
    rec.lang = "fa-IR";
    rec.onresult = (event: SpeechRecognitionEvent) => {
      const text = event.results[0]?.[0]?.transcript ?? "";
      if (text) onText(text);
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }
  return { listening, start };
}

function QuickAdd({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState("whatsapp");
  const [service, setService] = useState("");
  const [country, setCountry] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const countries = useMemo(() => countriesForService(service || null), [service]);
  const voice = useVoice((text) => {
    if (!fullName) setFullName(text);
    else setPhone(text);
  });

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const created = await api<{ id: string }>("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          phone,
          source,
          service: service || null,
          country: country || null,
          city: "تهران",
          next_action: "تماس اول",
        }),
      });
      onCreated(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()} role="presentation">
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>ثبت سریع سرنخ</h2>
        <p className="muted">فقط نام کافی است. بقیه با پیش‌فرض‌های هوشمند پر می‌شود.</p>
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <label className="field">
            نام
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثلاً سارا محمدی" />
          </label>
          <label className="field">
            تلفن
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="۰۹۱۲..." />
          </label>
        </div>
        <p className="muted">منبع</p>
        <div className="chips">
          {SOURCES.map((item) => (
            <button key={item.id} className={`chip ${source === item.id ? "on" : ""}`} onClick={() => setSource(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="muted">خدمت</p>
        <div className="chips">
          {SERVICES.map((item) => (
            <button
              key={item.id}
              className={`chip ${service === item.id ? "on" : ""}`}
              onClick={() => {
                setService(item.id);
                setCountry(item.countries[0] ?? "");
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        {service ? (
          <>
            <p className="muted">کشور</p>
            <div className="chips">
              {countries.map((item) => (
                <button key={item.id} className={`chip ${country === item.id ? "on" : ""}`} onClick={() => setCountry(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {error ? <p style={{ color: "var(--hot)" }}>{error}</p> : null}
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button className="btn" disabled={busy || !fullName.trim()} onClick={submit}>
            ثبت سرنخ
          </button>
          <button className="btn secondary" onClick={voice.start}>
            <Mic size={16} /> {voice.listening ? "در حال شنیدن..." : "ورود صوتی"}
          </button>
          <button className="btn secondary" onClick={onClose}>
            بستن
          </button>
        </div>
      </div>
    </div>
  );
}

function PasteParse({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [text, setText] = useState("");
  const [fields, setFields] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const voice = useVoice((spoken) => setText((prev) => `${prev} ${spoken}`.trim()));

  async function parse() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ fields: Record<string, unknown>; source: string; warning?: string; missingKey?: boolean }>(
        "/api/ai/parse",
        { method: "POST", body: JSON.stringify({ text }) },
      );
      setFields(result.fields);
      setNote(
        result.missingKey
          ? "کلید Gemini نیست؛ استخراج ساده از متن انجام شد."
          : result.source === "gemini"
            ? "فیلدها با Gemini استخراج شد. قبل از ثبت بازبینی کنید."
            : result.warning || "استخراج انجام شد.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "استخراج نشد");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!fields) return;
    setBusy(true);
    try {
      const created = await api<{ id: string }>("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          ...fields,
          full_name: fields.full_name || "سرنخ بدون نام",
          notes: fields.notes || text,
        }),
      });
      onCreated(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()} role="presentation">
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>چسباندن پیام و استخراج سرنخ</h2>
        <p className="muted">متن واتس‌اپ، فرم سایت یا ایمیل را بچسبانید تا فیلدها پر شوند.</p>
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="سلام، من و همسرم می‌خوایم با تمکن مالی بریم اسپانیا..." />
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button className="btn" disabled={busy || !text.trim()} onClick={parse}>
            استخراج فیلدها
          </button>
          <button className="btn secondary" onClick={voice.start}>
            <Mic size={16} /> صوت
          </button>
        </div>
        {note ? <p className="muted">{note}</p> : null}
        {fields ? (
          <div className="card" style={{ marginTop: 12 }}>
            {Object.entries(fields).map(([key, value]) => (
              <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "4px 0" }}>
                <span className="muted">{FIELD_LABELS[key] ?? key}</span>
                <strong>{displayField(key, value)}</strong>
              </div>
            ))}
            <button className="btn" style={{ marginTop: 10 }} disabled={busy} onClick={save}>
              تأیید و ثبت سرنخ
            </button>
          </div>
        ) : null}
        {error ? <p style={{ color: "var(--hot)" }}>{error}</p> : null}
        <button className="btn secondary" style={{ marginTop: 12 }} onClick={onClose}>
          بستن
        </button>
      </div>
    </div>
  );
}
