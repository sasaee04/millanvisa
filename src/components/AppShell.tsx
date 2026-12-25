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
  Search,
  Bell,
  PanelRightClose,
  PanelRightOpen,
  Menu,
  Wallet,
  ListTodo,
  Contact,
  BellRing,
  Ticket,
  Globe,
  Calculator,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/client";
import { COUNTRIES, SERVICES, SOURCES, countriesForService, labelOf } from "@/lib/catalog";
import { toFaDigits } from "@/lib/format";
import { Avatar } from "@/components/ui";
import { isApplicantPath, isPublicPath } from "@/lib/routes";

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
  { href: "/crm", label: "خانه", icon: LayoutDashboard, group: "خانه" },
  { href: "/leads", label: "لیدها", icon: Users, group: "جذب مشتری" },
  { href: "/pipeline", label: "پایپ‌لاین", icon: Kanban, group: "جذب مشتری" },
  { href: "/marketing", label: "بازاریابی", icon: Megaphone, group: "جذب مشتری" },
  { href: "/seo", label: "سئو", icon: FileSearch, group: "جذب مشتری" },
  { href: "/inbox", label: "صندوق پیام", icon: Inbox, group: "جذب مشتری" },
  { href: "/cases", label: "پرونده‌ها", icon: FolderOpen, group: "پرونده‌ها" },
  { href: "/cartable", label: "کارتابل", icon: ClipboardCheck, group: "پرونده‌ها" },
  { href: "/approvals", label: "تأییدها", icon: ClipboardCheck, group: "پرونده‌ها" },
  { href: "/documents", label: "مدارک", icon: FileSearch, group: "پرونده‌ها" },
  { href: "/booking", label: "رزروها", icon: CalendarDays, group: "پرونده‌ها" },
  { href: "/finance", label: "مالی", icon: Wallet, group: "مالی" },
  { href: "/kb", label: "پایگاه دانش", icon: BookOpen, group: "دانش و محتوا" },
  { href: "/blog", label: "وبلاگ", icon: BookOpen, group: "دانش و محتوا" },
  { href: "/forum", label: "انجمن", icon: Inbox, group: "دانش و محتوا" },
  { href: "/testimonials", label: "نظرات", icon: Users, group: "دانش و محتوا" },
  { href: "/admin", label: "پنل مدیریت", icon: ShieldCheck, group: "مدیریت" },
  { href: "/reports", label: "گزارش‌ها", icon: BarChart3, group: "مدیریت" },
  { href: "/settings", label: "تنظیمات", icon: Settings, group: "مدیریت" },
  { href: "/audit", label: "لاگ", icon: ScrollText, group: "مدیریت" },
  { href: "/tools", label: "ابزارهای هوشمند", icon: Sparkles, group: "مدیریت" },
];

const APPLICANT_NAV = [
  { href: "/me", label: "خانه (دوقلوی دیجیتال)", icon: Sparkles },
  { href: "/me/case", label: "پرونده من", icon: FolderOpen },
  { href: "/me/documents", label: "مدارک", icon: FileSearch },
  { href: "/me/payments", label: "پرداخت‌ها", icon: Wallet },
  { href: "/me/appointments", label: "نوبت‌ها", icon: CalendarDays },
  { href: "/me/messages", label: "پیام‌ها/تیکت", icon: Ticket },
  { href: "/me/settings", label: "تنظیمات", icon: Settings },
];

const PAGE_HELP: Record<string, string> = {
  "/crm": "کار امروز، سرنخ‌های نیازمند تماس، پرونده‌های منتظر، تأییدها و پرداخت‌های باز.",
  "/leads": "فهرست لیدها برای تماس و تبدیل.",
  "/pipeline": "جابه‌جایی لید در پایپ‌لاین.",
  "/cases": "پرونده‌های باز و وضعیت هر پرونده.",
  "/tools": "ابزارهای کم‌استفاده و آزمایشی.",
  "/me": "دوقلوی دیجیتال پرونده شما از داده واقعی.",
};

type Me = {
  staff: { name: string; email: string; role?: string; roleLabel?: string; owner?: boolean; adminPanel?: boolean; menus?: string[]; onboardingDone?: boolean };
  gemini: { configured: boolean; model: string; missingMessage: string | null };
};

const ROLE_NAV: Record<string, string[]> = {
  admin: NAV.map((item) => item.href),
  sales_manager: ["/crm", "/leads", "/pipeline", "/marketing", "/inbox", "/cases", "/cartable", "/approvals", "/documents", "/booking", "/finance", "/kb", "/blog", "/forum", "/testimonials", "/reports", "/audit", "/settings", "/tools"],
  consultant: ["/crm", "/leads", "/pipeline", "/inbox", "/cases", "/cartable", "/approvals", "/documents", "/booking", "/kb", "/tools"],
  accountant: ["/crm", "/finance", "/reports", "/settings"],
  marketing: ["/crm", "/inbox", "/marketing", "/seo", "/kb", "/blog", "/testimonials", "/forum", "/reports", "/settings"],
  viewer: ["/crm"],
};

function isActive(pathname: string, href: string) {
  return href === "/crm" || href === "/me" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  nav,
  pathname,
  pendingApprovals,
  roleReady,
  roleError,
}: {
  nav: typeof NAV;
  pathname: string;
  pendingApprovals: number;
  roleReady: boolean;
  roleError: string;
}) {
  return (
    <nav className="nav" aria-label="منوی اصلی">
      {!roleReady ? <div className="nav-group">{roleError || "در حال خواندن نقش..."}</div> : null}
      {nav.map((item, index) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        const showGroup = Boolean(item.group) && item.group !== nav[index - 1]?.group;
        return (
          <div key={item.href}>
            {showGroup ? <div className="nav-group">{item.group}</div> : null}
            <Link href={item.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined} title={item.label}>
              <Icon size={18} />
              <span className="nav-label">{item.label}</span>
              {item.href === "/approvals" && pendingApprovals ? <span className="sample nav-badge">{toFaDigits(pendingApprovals)}</span> : null}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [dark, setDark] = useState(false);
  const [quick, setQuick] = useState(false);
  const [paste, setPaste] = useState(false);
  const [roleError, setRoleError] = useState("");
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [tour, setTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [gate, setGate] = useState<"staff" | "applicant" | "guest" | "loading">("loading");

  useEffect(() => {
    const saved = localStorage.getItem("mv-theme");
    const preferDark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(preferDark);
    document.documentElement.classList.toggle("dark", preferDark);
    setCollapsed(localStorage.getItem("mv-sidebar") === "collapsed");
    return undefined;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadMe = () => {
      api<{ signedIn: boolean; kind: string; home: string; onboardingDone?: boolean }>("/api/auth/session").then((session) => {
        if (cancelled) return;
        if (!session.signedIn) {
          setGate("guest");
          setMe(null);
          return;
        }
        if (session.kind === "applicant") {
          setGate("applicant");
          setMe(null);
          setTour(!session.onboardingDone);
          return;
        }
        setGate("staff");
        api<Me>(`/api/me?fresh=${Date.now()}`).then((data) => {
          if (cancelled) return;
          setMe(data);
          setRoleError("");
          setTour(!data.staff.onboardingDone);
        }).catch((err) => {
          if (cancelled) return;
          setMe(null);
          setRoleError(err instanceof Error ? err.message : "نقش خوانده نشد");
        });
      }).catch(() => {
        if (cancelled) return;
        setGate("guest");
        setMe(null);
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
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onShow);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [pathname]);

  useEffect(() => {
    if (gate !== "staff") return;
    api("/api/jobs", { method: "POST" }).catch(() => undefined);
    const loadPending = () => {
      api<{ pending: number }>("/api/agent-actions?count=1").then((data) => setPendingApprovals(data.pending)).catch(() => setPendingApprovals(0));
    };
    loadPending();
    window.addEventListener("mv-approvals-changed", loadPending);
    window.addEventListener("focus", loadPending);
    return () => {
      window.removeEventListener("mv-approvals-changed", loadPending);
      window.removeEventListener("focus", loadPending);
    };
  }, [gate]);

  useEffect(() => {
    setMobileOpen(false);
    setCreateOpen(false);
    setNotesOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        window.dispatchEvent(new Event("mv-open-palette"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (isPublicPath(pathname)) return <>{children}</>;

  if (isApplicantPath(pathname)) {
    if (gate === "guest") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return <p className="muted" style={{ padding: 24 }}>برای دیدن پرونده وارد شوید.</p>;
    }
    if (gate === "staff") {
      router.replace("/crm");
      return <p className="muted" style={{ padding: 24 }}>در حال رفتن به میز کار...</p>;
    }
    return (
      <div className="app-shell applicant-shell">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">M</span>
            <div>
              <strong>میلان ویزا</strong>
              <span>پرونده متقاضی</span>
            </div>
          </div>
          <nav className="nav" aria-label="منوی متقاضی">
            {APPLICANT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className={isActive(pathname, item.href) ? "active" : ""}>
                  <Icon size={18} />
                  <span className="nav-label">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="workspace">
          <header className="top-chrome">
            <nav className="crumbs" aria-label="مسیر صفحه">
              <Link href="/me">خانه</Link>
              <span>/</span>
              <strong>{APPLICANT_NAV.find((item) => isActive(pathname, item.href))?.label ?? "پرونده"}</strong>
            </nav>
            <button className="icon-btn" onClick={toggleTheme} aria-label={dark ? "حالت روشن" : "حالت تیره"}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </header>
          <main className="main page-enter" id="main">{children}</main>
        </div>
        <nav className="bottom-nav applicant-bottom" aria-label="ناوبری متقاضی">
          <Link href="/me" className={pathname === "/me" ? "active" : ""}>خانه</Link>
          <Link href="/me/case" className={pathname.startsWith("/me/case") ? "active" : ""}>پرونده</Link>
          <Link href="/me/documents" className={pathname.startsWith("/me/documents") ? "active" : ""}>مدارک</Link>
          <Link href="/me/messages" className={pathname.startsWith("/me/messages") ? "active" : ""}>پیام</Link>
          <Link href="/me/settings" className={pathname.startsWith("/me/settings") ? "active" : ""}>حساب</Link>
        </nav>
      </div>
    );
  }

  if (gate === "guest") {
    router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    return <p className="muted" style={{ padding: 24 }}>برای ورود به میز کار وارد شوید.</p>;
  }
  if (gate === "applicant") {
    return (
      <div className="card" style={{ margin: 24 }}>
        <h1>این بخش فقط برای کارکنان است</h1>
        <p className="muted">حساب متقاضی به صفحه‌های داخلی دسترسی ندارد.</p>
        <Link className="btn" href="/me">بازگشت به پرونده من</Link>
      </div>
    );
  }

  const roleReady = Boolean(me?.staff.role);
  const allowed = roleReady ? (me?.staff.menus?.length ? me.staff.menus : (ROLE_NAV[me?.staff.role ?? "viewer"] ?? ROLE_NAV.viewer)) : [];
  const nav = NAV.filter((item) => allowed.includes(item.href) || (item.href === "/admin" && me?.staff.adminPanel) || item.href === "/tools" || item.href === "/crm");
  const toolPaths = ["/digital-twin", "/interview-sim", "/translation", "/currency", "/travel-planner", "/embassy-tracker", "/remittance", "/biometric-buddy", "/resume", "/tools"];
  const pathAllowed = !roleReady
    || allowed.some((href) => pathname === href || pathname.startsWith(`${href}/`))
    || (Boolean(me?.staff.adminPanel) && pathname.startsWith("/admin"))
    || toolPaths.some((href) => pathname === href || pathname.startsWith(`${href}/`))
    || pathname.startsWith("/cases/")
    || pathname.startsWith("/leads/")
    || ["/today", "/tasks", "/contacts", "/catalog", "/automation", "/portals", "/intake", "/privacy", "/notifications", "/assistant", "/tickets", "/contact", "/pricing", "/countries", "/assessment", "/faq", "/feedback", "/referral", "/partner"].some((href) => pathname === href || pathname.startsWith(`${href}/`));
  const current = NAV.find((item) => isActive(pathname, item.href));
  const canWrite = Boolean(me?.staff.role && me.staff.role !== "viewer");
  const bottom = [
    { href: "/crm", label: "خانه", icon: LayoutDashboard },
    { href: "/leads", label: "لید", icon: Users },
    { href: "/cases", label: "پرونده", icon: FolderOpen },
    { href: "/approvals", label: "تأیید", icon: ListTodo },
  ].filter((item) => nav.some((entry) => entry.href === item.href) || item.href === "/crm");

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mv-theme", next ? "dark" : "light");
  }

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("mv-sidebar", next ? "collapsed" : "open");
  }

  const userCard = (
    <div className="user-card">
      <Avatar name={me?.staff.name ?? "کارشناس"} />
      <div className="user-card-meta">
        <strong>{me?.staff.name ?? "کارشناس"}</strong>
        <div>{me?.staff.email ?? ""}</div>
        <span className="role-badge">{me?.staff.roleLabel ?? "در حال خواندن"}</span>
      </div>
    </div>
  );

  return (
    <>
      <a className="skip-link" href="#main">پرش به محتوا</a>
      <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">M</span>
            <div>
              <strong>میلان ویزا</strong>
              <span>میز کار کارشناسان</span>
            </div>
          </div>
          <NavList nav={nav} pathname={pathname} pendingApprovals={pendingApprovals} roleReady={roleReady} roleError={roleError} />
          <button className="btn secondary" onClick={toggleCollapsed} aria-label={collapsed ? "باز کردن نوار کناری" : "جمع کردن نوار کناری"}>
            {collapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
            <span className="collapse-label">{collapsed ? "باز کردن" : "جمع کردن"}</span>
          </button>
          {userCard}
        </aside>
        <div className="workspace">
          <header className="top-chrome">
            <button className="icon-btn mobile-only" onClick={() => setMobileOpen(true)} aria-label="باز کردن منو">
              <Menu size={18} />
            </button>
            <nav className="crumbs" aria-label="مسیر صفحه">
              <Link href="/crm">خانه</Link>
              {current && current.href !== "/crm" ? (
                <>
                  <span>/</span>
                  {current.group ? <><span>{current.group}</span><span>/</span></> : null}
                  <strong>{current.label}</strong>
                </>
              ) : <strong>خانه</strong>}
            </nav>
            <button className="top-search" onClick={() => window.dispatchEvent(new Event("mv-open-palette"))} aria-label="جستجوی سراسری">
              <Search size={16} />
              <span className="label">جستجو در سرنخ، پرونده و صفحه‌ها</span>
              <kbd>Ctrl+K</kbd>
            </button>
            {canWrite ? (
              <div className="rel">
                <button className="btn" onClick={() => setCreateOpen((value) => !value)} aria-expanded={createOpen} aria-haspopup="menu">
                  <Plus size={16} /> <span className="create-label">ایجاد سریع</span>
                </button>
                {createOpen ? (
                  <div className="menu-pop" role="menu">
                    <button role="menuitem" onClick={() => { setCreateOpen(false); setQuick(true); }}><Plus size={16} /> سرنخ سریع</button>
                    <button role="menuitem" onClick={() => { setCreateOpen(false); setPaste(true); }}><ClipboardPaste size={16} /> چسباندن پیام</button>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="rel">
              <button className="icon-btn" onClick={() => setNotesOpen((value) => !value)} aria-label="اعلان‌ها">
                <Bell size={18} />
                {pendingApprovals ? <span className="dot">{toFaDigits(pendingApprovals)}</span> : null}
              </button>
              {notesOpen ? (
                <div className="menu-pop">
                  <strong style={{ padding: "6px 10px" }}>اعلان‌ها</strong>
                  {pendingApprovals ? <Link href="/approvals">{toFaDigits(pendingApprovals)} مورد در صف تأیید</Link> : <span className="muted" style={{ padding: "6px 10px" }}>اعلان تازه‌ای نیست.</span>}
                  <Link href="/notifications">مرکز اعلان‌ها</Link>
                  <Link href="/today">کار امروز</Link>
                </div>
              ) : null}
            </div>
            <button className="icon-btn" onClick={toggleTheme} aria-label={dark ? "حالت روشن" : "حالت تیره"}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </header>
          <main className="main page-enter" id="main">
            {PAGE_HELP[pathname] ? <p className="muted">{PAGE_HELP[pathname]}</p> : null}
            {tour ? (
              <div className="card">
                <strong>آشنایی با میز کار · قدم {tourStep + 1} از ۳</strong>
                <p>{["خانه کار امروز را از منوی خانه باز کنید.", "لید را از جذب مشتری باز کنید و بعد از تبدیل، پرونده را ببینید.", "تأییدها و پرداخت‌های باز از همین خانه یک‌کلیکی هستند."][tourStep]}</p>
                <button className="btn" onClick={async () => {
                  if (tourStep < 2) setTourStep(tourStep + 1);
                  else {
                    await api("/api/auth/onboarding", { method: "POST" }).catch(() => undefined);
                    setTour(false);
                  }
                }}>{tourStep < 2 ? "بعدی" : "پایان آشنایی"}</button>
              </div>
            ) : null}
            {me?.gemini.missingMessage ? <div className="banner">{me.gemini.missingMessage}</div> : null}
            {!pathAllowed ? (
              <div className="card">
                <h1>این بخش برای نقش {me?.staff.roleLabel} باز نیست</h1>
                <p className="muted">از منو به بخش‌های مجاز بروید.</p>
                <button className="btn" onClick={() => router.push("/crm")}>بازگشت به خانه</button>
              </div>
            ) : null}
            {pathAllowed ? children : null}
          </main>
        </div>
      </div>
      {mobileOpen ? (
        <>
          <div className="drawer-back" onClick={() => setMobileOpen(false)} />
          <aside className="mobile-drawer" aria-label="منوی موبایل">
            <div className="brand">
              <span className="brand-mark" aria-hidden="true">M</span>
              <div>
                <strong>میلان ویزا</strong>
                <span>میز کار کارشناسان</span>
              </div>
            </div>
            <NavList nav={nav} pathname={pathname} pendingApprovals={pendingApprovals} roleReady={roleReady} roleError={roleError} />
            {userCard}
            <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setMobileOpen(false)}>بستن منو</button>
          </aside>
        </>
      ) : null}
      <nav className="bottom-nav" aria-label="ناوبری پایین">
        {bottom.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} className={active ? "active" : ""}>
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
        <button className={mobileOpen ? "active" : ""} onClick={() => setMobileOpen(true)}>
          <Menu size={18} />
          بیشتر
        </button>
      </nav>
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
      <div className="card modal" role="dialog" aria-modal="true" aria-label="ثبت سریع سرنخ" onClick={(e) => e.stopPropagation()}>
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
        {error ? <p className="field-error">{error}</p> : null}
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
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
      <div className="card modal" role="dialog" aria-modal="true" aria-label="چسباندن پیام" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>چسباندن پیام و استخراج سرنخ</h2>
        <p className="muted">متن واتس‌اپ، فرم سایت یا ایمیل را بچسبانید تا فیلدها پر شوند.</p>
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="سلام، من و همسرم می‌خوایم با تمکن مالی بریم اسپانیا..." />
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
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
        {error ? <p className="field-error">{error}</p> : null}
        <button className="btn secondary" style={{ marginTop: 12 }} onClick={onClose}>
          بستن
        </button>
      </div>
    </div>
  );
}
