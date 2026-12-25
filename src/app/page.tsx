"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatEuro } from "@/lib/format";

type Service = { process_key: string; name: string; description: string | null; is_sample: boolean };
type Price = { id: string; title: string; amount_eur: number; is_sample: boolean };
type Country = { id: string; label: string };
type Faq = { id: string; question: string; answer: string };
type Post = { slug: string; title: string };
type Testimonial = { id: string; display_name: string; body: string };

export default function PublicHomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    api<{ services: Service[] }>("/api/public/services").then((data) => setServices(data.services)).catch(() => setServices([]));
    api<{ prices: Price[] }>("/api/public/site?view=pricing").then((data) => setPrices(data.prices)).catch(() => setPrices([]));
    api<{ countries: Country[] }>("/api/public/site?view=countries").then((data) => setCountries(data.countries)).catch(() => setCountries([]));
    api<{ faqs: Faq[] }>("/api/public/site?view=faq").then((data) => setFaqs(data.faqs)).catch(() => setFaqs([]));
    api<{ posts: Post[] }>("/api/public/site?view=blog").then((data) => setPosts(data.posts)).catch(() => setPosts([]));
    api<{ items: Testimonial[] }>("/api/public/site?view=testimonials").then((data) => setTestimonials(data.items)).catch(() => setTestimonials([]));
  }, []);

  return (
    <div className="welcome-page">
      <div className="welcome-glow" style={{ top: -120, right: -80, width: 420, height: 420, background: "rgba(37,99,235,.28)" }} />
      <div className="welcome-glow" style={{ top: "30%", left: -120, width: 480, height: 480, background: "rgba(79,70,229,.28)" }} />
      <div className="welcome-grid" />
      <header className="public-home-bar">
        <Link href="/" style={{ display: "flex", gap: 12, alignItems: "center", color: "#fff" }}>
          <span className="brand-mark" style={{ width: 48, height: 48, borderRadius: 16, background: "linear-gradient(135deg,#4f46e5,#7c3aed,#f59e0b)" }}>M</span>
          <strong style={{ fontSize: 24 }}>millan<span style={{ color: "#818cf8" }}>visa</span></strong>
        </Link>
        <nav className="public-home-nav" aria-label="صفحه‌های عمومی">
          <Link href="/countries">کشورها</Link>
          <Link href="/pricing">هزینه‌ها</Link>
          <Link href="/testimonials">نظرات</Link>
          <Link href="/faq">پرسش‌ها</Link>
          <Link href="/blog">وبلاگ</Link>
          <Link href="/contact">تماس</Link>
          <Link href="/track">پیگیری</Link>
          <Link href="/login">ورود</Link>
        </nav>
      </header>
      <main className="public-home-main">
        <div className="public-home-kicker">
          <span style={{ width: 8, height: 8, borderRadius: 999, background: "#34d399" }} />
          پرتال میلان ویزا · شروع از همین صفحه
        </div>
        <h1>مسیر ویزا را از ارزیابی تا نتیجه در یک پرونده دنبال کنید</h1>
        <p>درخواست را ثبت کنید، وارد حساب شوید و وضعیت واقعی مدارک، پرداخت و نوبت را در دوقلوی دیجیتال ببینید. صدور ویزا تضمین نمی‌شود.</p>
        <div className="public-home-cta">
          <Link href="/assessment" className="btn">ارزیابی رایگان شانس ویزا</Link>
          <Link href="/apply" className="btn secondary public-home-secondary">ثبت درخواست</Link>
          <Link href="/login" className="btn secondary public-home-secondary">ورود</Link>
        </div>
      </main>

      <section className="public-home-section">
        <h2>خدمات</h2>
        {services.length === 0 ? <p className="muted">خدمت فعالی در کاتالوگ ثبت نشده است. <Link href="/apply">ثبت درخواست</Link></p> : null}
        <div className="public-home-grid">
          {services.map((item) => (
            <Link key={item.process_key} href="/apply" className="card public-home-card">
              <strong>{item.name}</strong>
              <div className="muted">{item.description || "از کاتالوگ خدمات"}{item.is_sample ? " · نمونه" : ""}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="public-home-section">
        <h2>کشورها</h2>
        {countries.length === 0 ? <p className="muted">راهنمای کشوری ثبت نشده است. <Link href="/countries">صفحه کشورها</Link></p> : null}
        <div className="public-home-grid">
          {countries.map((item) => (
            <Link key={item.id} href="/countries" className="card public-home-card"><strong>{item.label}</strong></Link>
          ))}
        </div>
      </section>

      <section className="public-home-section">
        <h2>هزینه‌ها</h2>
        {prices.length === 0 ? <p className="muted">قیمتی ثبت نشده است. <Link href="/pricing">فهرست هزینه‌ها</Link></p> : null}
        <div className="public-home-grid">
          {prices.slice(0, 6).map((item) => (
            <div key={item.id} className="card public-home-card">
              <strong>{item.title}</strong>
              <div>{formatEuro(item.amount_eur)}{item.is_sample ? " · نمونه" : ""}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="public-home-section">
        <h2>نظرات</h2>
        {testimonials.length === 0 ? <p className="muted">نظر منتشرشده‌ای نیست. <Link href="/testimonials">صفحه نظرات</Link></p> : null}
        <div className="public-home-grid">
          {testimonials.slice(0, 3).map((item) => (
            <div key={item.id} className="card public-home-card">
              <strong>{item.display_name}</strong>
              <p className="muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="public-home-section">
        <h2>پرسش‌ها</h2>
        {faqs.length === 0 ? <p className="muted">پرسشی ثبت نشده است. <Link href="/faq">پایگاه پرسش</Link></p> : null}
        {faqs.slice(0, 4).map((item) => (
          <div key={item.id} className="card public-home-card" style={{ marginBottom: 12 }}>
            <strong>{item.question}</strong>
            <p className="muted">{item.answer}</p>
          </div>
        ))}
      </section>

      <section className="public-home-section">
        <h2>وبلاگ</h2>
        {posts.length === 0 ? <p className="muted">مطلب منتشرشده‌ای نیست. <Link href="/blog">وبلاگ</Link></p> : null}
        <div className="public-home-grid">
          {posts.slice(0, 3).map((item) => (
            <Link key={item.slug} href={`/blog/${item.slug}`} className="card public-home-card"><strong>{item.title}</strong></Link>
          ))}
        </div>
      </section>

      <footer className="public-home-footer">
        <div className="public-home-nav">
          <Link href="/apply">ثبت درخواست</Link>
          <Link href="/assessment">ارزیابی</Link>
          <Link href="/track">پیگیری</Link>
          <Link href="/contact">تماس</Link>
          <Link href="/faq">پرسش‌ها</Link>
          <Link href="/blog">وبلاگ</Link>
          <Link href="/login">ورود</Link>
          <Link href="/register">ثبت‌نام متقاضی</Link>
        </div>
        <p>میلان ویزا · اطلاعات پیگیری عمومی محدود است · صدور ویزا تضمین نمی‌شود</p>
      </footer>
    </div>
  );
}
