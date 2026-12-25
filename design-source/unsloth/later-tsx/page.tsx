import Link from "next/link";
import { Sparkles, ArrowLeft, ShieldCheck, Compass, Bot } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative overflow-x-hidden min-h-screen flex flex-col justify-between">
      
      {/* ویدیو پس‌زمینه و روکش مات */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 bg-slate-900">
        <video 
          autoPlay 
          muted 
          loop 
          playsInline 
          className="absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
        >
          <source src="https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-41528-large.mp4" type="video/mp4" />
          مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
        </video>
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#6366f108_1px,transparent_1px),linear-gradient(to_bottom,#6366f108_1px,transparent_1px)] bg-[size:3rem_3rem]"></div>
      </div>

      {/* هدر */}
      <header className="relative z-20 max-w-7xl mx-auto px-6 h-24 flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-amber-500 flex items-center justify-center text-white font-black text-2xl shadow-2xl shadow-indigo-600/50">
            M
          </div>
          <span className="text-2xl font-black tracking-tight text-white">millan<span className="text-indigo-400">visa</span></span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/login" className="text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition">
            ورود به پنل
          </Link>
          <Link href="/dashboard" className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-indigo-600/30 transition flex items-center gap-2">
            <span>شروع سفر به اسپانیا</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* محتوای هیرو */}
      <main className="relative z-20 max-w-5xl mx-auto px-6 py-12 text-center space-y-8 my-auto">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold backdrop-blur-md shadow-lg">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          <span>هوش مصنوعی اختصاصی مهاجرت به اسپانیا (Digital Twin AI)</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-tight">
          رویای زندگی زیر آفتاب <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400">اسپانیا</span> با هوش مصنوعی.
        </h1>

        <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed font-light">
          از دریافت ویزای تمکن مالی (Non-Lucrative) تا ثبت شرکت و خرید ملک در بارسلونا و مادرید؛ امن‌ترین مسیر با شبیه‌ساز زنده هوش مصنوعی.
        </p>

        <div className="max-w-xl mx-auto bg-slate-900/90 backdrop-blur-2xl border border-slate-800 rounded-3xl p-3 shadow-2xl flex flex-col sm:flex-row items-center gap-3">
          <input 
            type="text" 
            placeholder="کدام شهر اسپانیا را دوست دارید؟ (بارسلونا، مادرید...)" 
            className="w-full bg-transparent px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <Link href="/dashboard/digital-twin" className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-sm shadow-xl shadow-orange-600/30 transition flex-shrink-0 text-center">
            ارزیابی آنی اسپانیا ⚡
          </Link>
        </div>

        {/* کارت‌های آماری */}
        <div className="pt-8 grid grid-cols-3 gap-6 max-w-2xl mx-auto border-t border-slate-800/80 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white">۱,۲۰۰+</div>
            <span className="text-[11px] text-slate-400">پرونده موفق در اسپانیا</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-amber-400">۰ تا ۱۰۰</div>
            <span className="text-[11px] text-slate-400">همراهی حقوقی و اقامت</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-indigo-400">۲۴/۷</div>
            <span className="text-[11px] text-slate-400">پشتیبانی هوش مصنوعی</span>
          </div>
        </div>
      </main>

      {/* فوتر */}
      <footer className="relative z-20 max-w-7xl mx-auto px-6 py-8 text-center text-xs text-slate-500 w-full border-t border-slate-900">
        تمامی حقوق برای سامانه هوشمند «میلان ویزا» (MillanVisa) محفوظ است.
      </footer>
    </div>
  );
}
