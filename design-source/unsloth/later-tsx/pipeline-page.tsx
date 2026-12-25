"use client";

import { useState } from "react";
import { Plus, Search, Filter, MoreHorizontal, User, Phone, ArrowRight } from "lucide-react";

interface Lead {
  id: string;
  name: string;
  visaType: string;
  score: number;
  date: string;
}

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([
    { id: "1", name: "سارا احمدی", visaType: "ویزای تحصیلی کانادا", score: 88, date: "امروز" },
    { id: "2", name: "کامران بهرامی", visaType: "ویزای کاری آلمان", score: 75, date: "دیروز" },
    { id: "3", name: "پویا ناصری", visaType: "سرمایه‌گذاری فرانسه", score: 92, date: "۳ روز پیش" },
  ]);

  return (
    <div className="p-6 sm:p-8 space-y-8 max-w-7xl mx-auto">
      
      {/* هدر صفحه */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">قیف فروش و مدیریت موکلان (Pipeline)</h1>
          <p className="text-xs text-slate-400 mt-1">مدیریت و پیگیری وضعیت لیدها در مراحل مختلف جذب و پذیرش.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>ثبت لید جدید</span>
          </button>
        </div>
      </div>

      {/* ابزار جستجو و فیلتر */}
      <div className="flex items-center justify-between bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-3 w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="جستجوی نام موکل یا نوع ویزا..." 
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
          />
        </div>
        <button className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition">
          <Filter className="w-3.5 h-3.5" />
          <span>فیلتر پیشرفته</span>
        </button>
      </div>

      {/* ستون‌های کانبان (Pipeline Columns) */}
      <div className="grid sm:grid-cols-3 gap-6 items-start">
        
        {/* ستون اول: ارزیابی اولیه */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="font-bold text-white text-sm">ارزیابی اولیه ({leads.length})</h3>
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
          </div>

          <div className="space-y-3">
            {leads.map((lead) => (
              <div key={lead.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 hover:border-indigo-500/50 transition cursor-pointer group">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs group-hover:text-indigo-400 transition">{lead.name}</span>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-bold">AI: {lead.score}%</span>
                </div>
                <p className="text-[11px] text-slate-400">{lead.visaType}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[10px] text-slate-500">
                  <span>{lead.date}</span>
                  <button className="text-indigo-400 hover:underline flex items-center gap-1">
                    <span>انتقال</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ستون دوم: در حال مشاوره */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="font-bold text-white text-sm">در حال مشاوره (۲)</h3>
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          </div>
          <div className="text-center py-10 text-slate-500 text-xs">
            هیچ موردی در این مرحله نیست
          </div>
        </div>

        {/* ستون سوم: قرارداد بسته شده */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="font-bold text-white text-sm">قرارداد بسته شده (۱)</h3>
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-xs">الهام حسینی</span>
              <span className="text-[10px] text-emerald-400 font-semibold">تکمیل وجه</span>
            </div>
            <p className="text-[11px] text-slate-400">شروع پرونده رسمی ویزای توریستی</p>
          </div>
        </div>

      </div>
    </div>
  );
}
