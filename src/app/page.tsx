"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { toFaDigits } from "@/lib/format";

type Home = {
  gemini: boolean;
  services: { process_key: string; name: string; description: string | null; is_sample: boolean }[];
  cards: { city: string; route: string; visa: string; status: string; sample: boolean; example: boolean }[];
  stats: { value: string; label: string; numeric: boolean }[];
};

const PUBLIC_LINKS = [
  ["/countries", "کشورها"],
  ["/pricing", "هزینه‌ها"],
  ["/testimonials", "نظرات"],
  ["/faq", "پرسش‌ها"],
  ["/blog", "وبلاگ"],
  ["/contact", "تماس"],
  ["/track", "پیگیری"],
  ["/apply", "ثبت درخواست"],
  ["/register", "ثبت‌نام"],
] as const;

export default function PublicHomePage() {
  const router = useRouter();
  const [home, setHome] = useState<Home | null>(null);
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Home>("/api/public/home").then(setHome).catch(() => setHome({ gemini: false, services: [], cards: [], stats: [] }));
  }, []);

  function assessmentHref() {
    const params = new URLSearchParams({ destination: "Spain" });
    if (goal.trim()) params.set("goal", goal.trim());
    return `/assessment?${params.toString()}`;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuggestion("");
    try {
      if (home?.gemini && goal.trim()) {
        const result = await api<{ suggestion: string | null; labelled: boolean }>("/api/public/spain-suggest", {
          method: "POST",
          body: JSON.stringify({ goal }),
        });
        if (result.suggestion) {
          setSuggestion(result.suggestion);
          setBusy(false);
          return;
        }
      }
      router.push(assessmentHref());
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارزیابی شروع نشد");
      setBusy(false);
    }
  }

  return (
    <div className="spain-home relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-slate-950 text-slate-100 antialiased">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="spain-float absolute -top-32 -right-32 h-[500px] w-[500px] rounded-full bg-blue-600/25 blur-[120px]" />
        <div className="spain-float-delayed absolute top-1/3 -left-32 h-[600px] w-[600px] rounded-full bg-indigo-600/25 blur-[140px]" />
        <div className="spain-float absolute -bottom-32 right-1/4 h-[450px] w-[450px] rounded-full bg-amber-500/15 blur-[130px]" />
        <div className="spain-mesh absolute inset-0" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3 text-white">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-amber-500 text-2xl font-black text-white shadow-xl shadow-indigo-600/30">M</span>
            <span className="truncate text-xl font-black tracking-tight sm:text-2xl">millan<span className="text-indigo-400">visa</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link href="/login" className="whitespace-nowrap text-xs font-semibold text-slate-300 hover:text-white sm:text-sm">ورود به پنل</Link>
            <Link href="/assessment?destination=Spain" className="hidden whitespace-nowrap rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 sm:inline-flex sm:text-sm">
              شروع سفر مهاجرتی ✈️
            </Link>
          </div>
        </div>
        <Link href="/assessment?destination=Spain" className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 sm:hidden">
          شروع سفر مهاجرتی ✈️
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-400" aria-label="صفحه‌های عمومی">
          {PUBLIC_LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-white">{label}</Link>
          ))}
        </nav>
      </header>

      <main className="relative z-20 mx-auto w-full max-w-5xl space-y-8 px-6 py-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-300 shadow-lg backdrop-blur-md">
          <span className="spain-ping h-2.5 w-2.5 rounded-full bg-amber-400" />
          مسیر هوشمند اسپانیا با دوقلوی دیجیتال
        </div>
        <h1 className="text-4xl font-black leading-tight tracking-tight text-white sm:text-6xl lg:text-7xl">
          مسیر هوشمند شما تا <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-amber-300 bg-clip-text text-transparent">اسپانیا</span>
        </h1>
        <p className="mx-auto max-w-2xl text-sm font-light leading-relaxed text-slate-300 sm:text-lg">
          هدفتان را بگویید تا ارزیابی با مقصد اسپانیا شروع شود. دوقلوی دیجیتال بعد از ثبت درخواست، مدارک، پرداخت و نوبت را از داده واقعی پرونده نشان می‌دهد. صدور ویزا تضمین نمی‌شود.
        </p>

        <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-3xl border border-slate-800 bg-slate-900/90 p-3 shadow-2xl backdrop-blur-2xl sm:flex-row">
          <input
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder="هدفت در اسپانیا چیه؟ (تحصیل، کار، اقامت، توریستی…)"
            className="w-full bg-transparent px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button disabled={busy} className="w-full shrink-0 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:from-indigo-500 hover:to-violet-500 sm:w-auto">
            {busy ? "در حال بررسی..." : "ارزیابی آنی با AI ⚡"}
          </button>
        </form>
        {error ? <p className="text-sm text-amber-300">{error}</p> : null}
        {suggestion ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-indigo-500/30 bg-slate-900/80 p-4 text-right">
            <p className="text-xs font-bold text-indigo-300">پیشنهاد هوش مصنوعی</p>
            <p className="mt-2 text-sm leading-7 text-slate-200">{suggestion}</p>
            <Link href={assessmentHref()} className="mt-3 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">ادامه ارزیابی اسپانیا</Link>
          </div>
        ) : null}

        <div className="mx-auto grid max-w-3xl gap-4 pt-4 text-right sm:grid-cols-2 lg:grid-cols-3">
          {(home?.cards ?? []).map((card) => (
            <div key={card.route} className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="text-xl">✈️</span>
                <div>
                  <div className="text-xs font-bold text-white">مسیر: {card.route}</div>
                  <div className="text-[11px] text-slate-300">{card.visa}{card.sample || card.example ? " · نمونه" : ""}</div>
                  <span className="text-[10px] text-emerald-400">{card.status}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-6 border-t border-slate-800/80 pt-8 text-center">
          {(home?.stats ?? []).map((stat) => (
            <div key={stat.label}>
              <div className="text-2xl font-black text-white sm:text-3xl">{stat.numeric ? toFaDigits(stat.value) : stat.value}</div>
              <span className="text-[11px] text-slate-400">{stat.label}</span>
            </div>
          ))}
        </div>
      </main>

      <section className="relative z-20 mx-auto w-full max-w-5xl px-6 py-8">
        <h2 className="text-2xl font-black text-white">مسیرهای ویزای اسپانیا</h2>
        <p className="mt-2 text-sm leading-7 text-slate-400">این فهرست از کاتالوگ فعال خوانده می‌شود. ویزای طلایی اسپانیا ارائه نمی‌شود.</p>
        {home && home.services.length === 0 ? <p className="mt-4 text-sm text-slate-400">مسیر اسپانیا هنوز در کاتالوگ ثبت نشده است. <Link href="/apply" className="text-indigo-300">ثبت درخواست</Link></p> : null}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(home?.services ?? []).map((item) => (
            <Link key={item.process_key} href={`/apply?service=${encodeURIComponent(item.process_key)}`} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-right">
              <strong className="text-white">{item.name}{item.is_sample ? " · نمونه" : ""}</strong>
              <p className="mt-2 text-sm leading-7 text-slate-400">{item.description || "از کاتالوگ خدمات"}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="relative z-20 mx-auto w-full max-w-5xl px-6 py-8">
        <h2 className="text-2xl font-black text-white">دوقلوی دیجیتال چطور کار می‌کند</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ["۱", "پروفایل", "هدف اسپانیا، نوع مسیر و اطلاعات اولیه در ارزیابی و ثبت درخواست ثبت می‌شود."],
            ["۲", "شبیه‌سازی دوقلو", "دوقلو از مرحله پرونده، مدارک، چک‌لیست، پرداخت و نوبت واقعی ساخته می‌شود."],
            ["۳", "برنامه قدم بعدی", "یک قدم بعدی مشخص می‌شود تا کار ناتمام پرونده معلوم باشد."],
            ["۴", "پیگیری تا نوبت", "وضعیت تا نوبت سفارت یا مرکز BLS اسپانیا در همان پرونده دنبال می‌شود."],
          ].map(([step, title, text]) => (
            <div key={step} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-right">
              <div className="text-xs font-bold text-amber-300">قدم {step}</div>
              <strong className="mt-1 block text-white">{title}</strong>
              <p className="mt-2 text-sm leading-7 text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-20 mx-auto w-full max-w-7xl border-t border-slate-900 px-6 py-8 text-center text-xs text-slate-500">
        <div className="mb-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
          {PUBLIC_LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-slate-300">{label}</Link>
          ))}
          <Link href="/login" className="hover:text-slate-300">ورود</Link>
        </div>
        <p>میلان ویزا · مسیر اسپانیا · صدور ویزا تضمین نمی‌شود</p>
      </footer>
    </div>
  );
}
