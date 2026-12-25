"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui";

const TOOLS = [
  ["/digital-twin", "آزمایشگاه دوقلوی دیجیتال", "صفحه آزمایشی جدا از دوقلوی پرونده واقعی"],
  ["/interview-sim", "تمرین مصاحبه", "تمرین پرسش‌های مصاحبه"],
  ["/translation", "ترجمه", "پیش‌نویس ترجمه مدارک"],
  ["/currency", "ماشین‌حساب ارز", "نرخ‌های ثبت‌شده"],
  ["/travel-planner", "برنامه سفر", "پیش‌نویس برنامه سفر"],
  ["/embassy-tracker", "پیگیری سفارت", "یادداشت پیگیری سفارت"],
  ["/remittance", "حواله", "یادداشت حواله"],
  ["/biometric-buddy", "بیومتریک و همراه", "راهنمای مراجعه"],
  ["/resume", "رزومه", "پیش‌نویس رزومه"],
] as const;

export default function ToolsPage() {
  return (
    <div className="grid">
      <PageHeader title="ابزارهای هوشمند" description="صفحه‌های کم‌استفاده و آزمایشی از منوی اصلی جدا شده‌اند و از اینجا باز می‌شوند." />
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {TOOLS.map(([href, title, hint]) => (
          <Link key={href} href={href} className="card interactive">
            <strong>{title}</strong>
            <div className="muted">{hint}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
