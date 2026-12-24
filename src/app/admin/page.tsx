"use client";

import Link from "next/link";

const ITEMS = [
  ["/admin/users", "کاربران", "دعوت، نقش، واحد و آخرین فعالیت"],
  ["/admin/roles", "نقش‌ها و دسترسی‌ها", "ماتریس ماژول و اقدام با دامنه داده"],
  ["/admin/org", "ساختار سازمانی", "شعبه، تیم و واحد با مدیر"],
  ["/admin/processes", "تعریف فرایند", "مدل‌ساز BPMN و سازنده مرحله‌ای"],
  ["/admin/forms", "فرم‌ساز", "فیلد، اعتبارسنجی و اتصال به خدمت"],
  ["/admin/cartable", "کارتابل", "کارهای مرحله، ارجاع، برگشت و تأیید"],
  ["/admin/cards", "شناسنامه و مستندات", "SIPOC، چاپ و بایگانی"],
  ["/admin/contracts", "قراردادها و سررسیدها", "رادار تمدید و یادآوری در صف تأیید"],
  ["/admin/reports", "گزارش‌ساز", "SLA، گلوگاه و خروجی"],
  ["/admin/settings", "تنظیمات سامانه", "پروفایل، شماره‌گذاری و تعطیلات"],
] as const;

export default function AdminHomePage() {
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>پنل مدیریت</h1>
          <p className="muted">تعریف نقش، کاربر، فرایند و فرم فقط از این بخش انجام می‌شود. دسترسی سمت سرور کنترل می‌شود.</p>
        </div>
      </div>
      <div className="grid kpis">
        {ITEMS.map(([href, title, hint]) => (
          <Link key={href} href={href} className="card">
            <strong>{title}</strong>
            <div className="muted">{hint}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
