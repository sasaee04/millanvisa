"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  LayoutDashboard, 
  Cpu, 
  FileText, 
  FolderArchive, 
  MessageSquare, 
  Settings, 
  LogOut, 
  ChevronRight,
  Shield,
  HelpCircle
} from "lucide-react";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    { name: "داشبورد من", href: "/dashboard", icon: LayoutDashboard },
    { name: "دوقلوی دیجیتال AI", href: "/dashboard/digital-twin", icon: Cpu },
    { name: "بارگذاری مدارک", href: "/dashboard/documents", icon: FileText },
    { name: "آرشیو و نسخه‌ها", href: "/dashboard/archive", icon: FolderArchive },
    { name: "پشتیبانی و چت", href: "/dashboard/support", icon: MessageSquare },
    { name: "سوالات متداول", href: "/faq", icon: HelpCircle },
    { name: "تنظیمات حساب", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <aside className={`${collapsed ? "w-20" : "w-72"} bg-slate-900 border-r border-slate-800 p-4 sm:p-6 flex flex-col justify-between transition-all duration-300 ease-in-out relative z-30`}>
      <div>
        {/* هدر سایدبار و دکمه ضامن */}
        <div className="flex items-center justify-between mb-10 px-2">
          <div className={`flex items-center gap-3 overflow-hidden transition-all duration-300 ${collapsed ? "opacity-0 w-0" : "opacity-100"}`}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-500/30 flex-shrink-0">
              M
            </div>
            <span className="text-xl font-bold tracking-tight text-white whitespace-nowrap">
              millan<span className="text-indigo-400">visa</span>
            </span>
          </div>
          <button 
            onClick={() => setCollapsed(!collapsed)} 
            className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition focus:outline-none"
            title="کوچک/بزرگ کردن منو"
          >
            <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
          </button>
        </div>

        {/* لیست منوها */}
        <nav className="space-y-1.5">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <Link 
                key={index}
                href={item.href}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white font-medium text-sm transition group"
              >
                <Icon className="w-5 h-5 flex-shrink-0 text-indigo-400 group-hover:text-indigo-300" />
                <span className={`whitespace-nowrap transition-opacity duration-300 ${collapsed ? "opacity-0 hidden" : "opacity-100"}`}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* بخش خروج */}
      <div className="pt-4 border-t border-slate-800">
        <Link 
          href="/auth/login"
          className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-red-400 hover:bg-red-500/10 font-medium text-sm transition group"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-300 ${collapsed ? "opacity-0 hidden" : "opacity-100"}`}>
            خروج از حساب
          </span>
        </Link>
      </div>
    </aside>
  );
}
