"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isLeapJalaaliYear, jalaaliMonthLength, toGregorian, toJalaali } from "jalaali-js";
import { fromFaDigits, toFaDigits } from "@/lib/format";

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {description ? <p className="muted">{description}</p> : null}
      </div>
      {actions ? <div className="action-bar">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
  spark,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  trend?: { label: string; dir?: "up" | "down" };
  spark?: number[];
}) {
  return (
    <div className="card stat-card">
      <div className="stat-top">
        <div className="muted">{label}</div>
        {icon ? <div className="stat-icon">{icon}</div> : null}
      </div>
      <div className="stat-value">{value}</div>
      {trend ? <div className={`stat-trend ${trend.dir ?? "up"}`}>{trend.label}</div> : null}
      {hint ? <div className="muted" style={{ fontSize: 12 }}>{hint}</div> : null}
      {spark && spark.length > 1 ? <Sparkline values={spark} /> : null}
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * 100;
      const y = 26 - ((value - min) / span) * 22;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points} style={{ color: "var(--brand)" }} />
    </svg>
  );
}

export function StatusPill({ children, tone = "info" }: { children: ReactNode; tone?: "ok" | "warn" | "hot" | "info" }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

export function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("") || "م";
  return <span className="avatar" aria-hidden="true">{initials}</span>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {hint ? <p className="muted">{hint}</p> : null}
    </div>
  );
}

export function Skeleton({ height = 16, width = "100%" }: { height?: number; width?: string | number }) {
  return <span className="skeleton" style={{ height, width, display: "block" }} />;
}

export function SkeletonBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="card grid" aria-busy="true" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} height={index === 0 ? 28 : 16} width={index === 0 ? "40%" : "100%"} />
      ))}
    </div>
  );
}

export function Timeline({ items }: { items: { id: string; title: ReactNode; meta?: ReactNode }[] }) {
  return (
    <div className="timeline">
      {items.map((item, index) => (
        <div key={item.id} className="timeline-item">
          <div className="rail">
            <span className="dot" />
            {index < items.length - 1 ? <span className="line" /> : null}
          </div>
          <div style={{ paddingBottom: 12 }}>
            <div>{item.title}</div>
            {item.meta ? <div className="muted">{item.meta}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Funnel({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <div className="funnel">
      {rows.map((row) => (
        <div key={row.label} className="funnel-row">
          <span>{row.label}</span>
          <div className="funnel-bar"><span style={{ width: `${Math.max(6, (row.count / max) * 100)}%` }} /></div>
          <strong>{toFaDigits(row.count)}</strong>
        </div>
      ))}
    </div>
  );
}

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <>
      <div className="drawer-back" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="topbar">
          <h2 style={{ margin: 0 }}>{title}</h2>
          <button className="btn secondary" onClick={onClose}>بستن</button>
        </div>
        {children}
      </aside>
    </>
  );
}

export function TableFrame({
  children,
  total,
  page,
  pageSize,
  onPage,
  empty,
}: {
  children: ReactNode;
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  empty?: boolean;
}) {
  const [compact, setCompact] = useState(false);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className={`card table-wrap leads-table ${compact ? "density-compact" : ""}`}>
      <div className="table-tools">
        <span className="muted">{toFaDigits(total)} ردیف</span>
        <div className="action-bar">
          <button className="btn secondary" onClick={() => setCompact((value) => !value)}>
            {compact ? "نمایش راحت" : "نمایش فشرده"}
          </button>
        </div>
      </div>
      {empty ? <EmptyState title="ردیفی برای نمایش نیست" hint="فیلتر را تغییر دهید یا مورد تازه‌ای ثبت کنید." /> : children}
      <div className="pager">
        <button className="btn secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>قبلی</button>
        <span className="muted">صفحه {toFaDigits(page)} از {toFaDigits(pages)}</span>
        <button className="btn secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>بعدی</button>
      </div>
    </div>
  );
}

export function usePaged<T>(rows: T[], pageSize = 12) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  const slice = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize]);
  return { page, setPage, pages, slice, pageSize, total: rows.length };
}

function parseJalali(value: string) {
  const parts = fromFaDigits(value).split(/[/-]/).map(Number);
  if (parts.length !== 3 || parts.some((item) => !item)) return null;
  return { jy: parts[0], jm: parts[1], jd: parts[2] };
}

function formatJalaliValue(jy: number, jm: number, jd: number) {
  return `${toFaDigits(jy)}/${toFaDigits(String(jm).padStart(2, "0"))}/${toFaDigits(String(jd).padStart(2, "0"))}`;
}

export function JalaliDatePicker({
  value,
  onChange,
  placeholder = "۱۴۰۵/۰۱/۰۱",
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}) {
  const parsed = parseJalali(value);
  const today = toJalaali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ jy: parsed?.jy ?? today.jy, jm: parsed?.jm ?? today.jm });
  const length = jalaaliMonthLength(view.jy, view.jm);
  const first = toGregorian(view.jy, view.jm, 1);
  const startWeekday = (new Date(first.gy, first.gm - 1, first.gd).getDay() + 1) % 7;
  const cells = [...Array(startWeekday).fill(null), ...Array.from({ length }, (_, index) => index + 1)];

  return (
    <div className="rel">
      {label ? <div className="muted" style={{ marginBottom: 6 }}>{label}</div> : null}
      <input
        className="jalali-input"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setOpen(true)}
        aria-label={label ?? "تاریخ شمسی"}
      />
      {open ? (
        <div className="jalali-pop" role="dialog" aria-label="تقویم شمسی">
          <div className="action-bar" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <button type="button" className="btn secondary" onClick={() => setView((prev) => prev.jm === 1 ? { jy: prev.jy - 1, jm: 12 } : { jy: prev.jy, jm: prev.jm - 1 })}>ماه قبل</button>
            <strong>{MONTHS[view.jm - 1]} {toFaDigits(view.jy)}{isLeapJalaaliYear(view.jy) ? "" : ""}</strong>
            <button type="button" className="btn secondary" onClick={() => setView((prev) => prev.jm === 12 ? { jy: prev.jy + 1, jm: 1 } : { jy: prev.jy, jm: prev.jm + 1 })}>ماه بعد</button>
          </div>
          <div className="jalali-grid">
            {WEEKDAYS.map((day) => <span key={day} className="muted" style={{ textAlign: "center", fontSize: 12 }}>{day}</span>)}
            {cells.map((day, index) => day ? (
              <button
                key={`${view.jy}-${view.jm}-${day}`}
                type="button"
                className={parsed && parsed.jy === view.jy && parsed.jm === view.jm && parsed.jd === day ? "on" : ""}
                onClick={() => {
                  onChange(formatJalaliValue(view.jy, view.jm, day));
                  setOpen(false);
                }}
              >
                {toFaDigits(day)}
              </button>
            ) : <span key={`e-${index}`} />)}
          </div>
          <button type="button" className="btn secondary" style={{ marginTop: 8, width: "100%" }} onClick={() => setOpen(false)}>بستن تقویم</button>
        </div>
      ) : null}
    </div>
  );
}

export function PublicShell({
  kicker,
  title,
  description,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="public-page">
      <header className="public-hero">
        <div className="public-bar">
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="brand-mark">M</span>
            <strong style={{ fontSize: 20 }}>millan<span style={{ color: "var(--brand)" }}>visa</span></strong>
          </a>
          <a href="/" className="muted" style={{ fontSize: 14 }}>بازگشت به صفحه اصلی</a>
        </div>
        <div className="public-intro">
          <div className="muted">{kicker}</div>
          <nav className="public-nav" aria-label="صفحه‌های عمومی" style={{ justifyContent: "center" }}>
            <a href="/">خانه</a>
            <a href="/countries">کشورها</a>
            <a href="/assessment">ارزیابی</a>
            <a href="/pricing">هزینه‌ها</a>
            <a href="/blog">وبلاگ</a>
            <a href="/faq">پرسش‌ها</a>
            <a href="/contact">تماس</a>
            <a href="/track">پیگیری</a>
            <a href="/apply">درخواست</a>
            <a href="/login">ورود</a>
          </nav>
          <h1>{title}</h1>
          <p className="muted" style={{ maxWidth: 640, margin: "0 auto" }}>{description}</p>
        </div>
      </header>
      <div className="public-wrap grid">{children}</div>
      <footer className="public-home-footer">
        <div className="public-home-nav" style={{ justifyContent: "center" }}>
          <a href="/">خانه</a>
          <a href="/apply">ثبت درخواست</a>
          <a href="/assessment">ارزیابی</a>
          <a href="/countries">کشورها</a>
          <a href="/pricing">هزینه‌ها</a>
          <a href="/testimonials">نظرات</a>
          <a href="/faq">پرسش‌ها</a>
          <a href="/blog">وبلاگ</a>
          <a href="/track">پیگیری</a>
          <a href="/contact">تماس</a>
          <a href="/login">ورود</a>
        </div>
        <p>میلان ویزا · صدور ویزا تضمین نمی‌شود</p>
      </footer>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="stepper" aria-label="مراحل">
      {steps.map((step, index) => (
        <div key={step} className={`step ${index === current ? "on" : ""}`}>
          <span className="n">{toFaDigits(index + 1)}</span>
          {step}
        </div>
      ))}
    </div>
  );
}
