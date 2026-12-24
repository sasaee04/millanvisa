"use client";

import Link from "next/link";
import { BarChart3, BookOpen, ClipboardCheck, ClipboardPaste, FileSearch, Settings, Shield, Users, Workflow } from "lucide-react";
import { PageHeader } from "@/components/ui";

const ITEMS = [
  ["/admin/users", "کاربران", "دعوت، نقش، واحد و آخرین فعالیت", Users],
  ["/admin/roles", "نقش‌ها و دسترسی‌ها", "ماتریس ماژول و اقدام با دامنه داده", Shield],
  ["/admin/org", "ساختار سازمانی", "شعبه، تیم و واحد با مدیر", Users],
  ["/admin/processes", "تعریف فرایند", "مدل‌ساز BPMN و سازنده مرحله‌ای", Workflow],
  ["/admin/forms", "فرم‌ساز", "فیلد، اعتبارسنجی و اتصال به خدمت", ClipboardPaste],
  ["/admin/cartable", "کارتابل", "کارهای مرحله، ارجاع، برگشت و تأیید", ClipboardCheck],
  ["/admin/cards", "شناسنامه و مستندات", "SIPOC، چاپ و بایگانی", BookOpen],
  ["/admin/contracts", "قراردادها و سررسیدها", "رادار تمدید و یادآوری در صف تأیید", FileSearch],
  ["/admin/reports", "گزارش‌ساز", "SLA، گلوگاه و خروجی", BarChart3],
  ["/admin/settings", "تنظیمات سامانه", "پروفایل، شماره‌گذاری و تعطیلات", Settings],
] as const;

export default function AdminHomePage() {
  return (
    <div className="grid">
      <PageHeader title="پنل مدیریت" description="تعریف نقش، کاربر، فرایند و فرم فقط از این بخش انجام می‌شود. دسترسی سمت سرور کنترل می‌شود." />
      <div className="grid kpis">
        {ITEMS.map(([href, title, hint, Icon]) => (
          <Link key={href} href={href} className="card interactive">
            <div className="stat-icon" style={{ marginBottom: 10 }}><Icon size={18} /></div>
            <strong>{title}</strong>
            <div className="muted">{hint}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
