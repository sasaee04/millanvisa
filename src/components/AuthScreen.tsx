"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { api } from "@/lib/client";

export function AuthScreen({ mode }: { mode: "login" | "register" | "forgot" }) {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "forgot") {
        const result = await api<{ message: string }>("/api/auth/forgot", { method: "POST", body: JSON.stringify({ username }) });
        setNotice(result.message);
        return;
      }
      if (mode === "register") {
        const result = await api<{ home: string }>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ full_name: fullName, phone, email, password }),
        });
        window.location.assign(result.home || "/me");
        return;
      }
      const result = await api<{ home: string; kind?: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      const next = params.get("next");
      const applicant = result.kind === "applicant" || result.home === "/me";
      const safeNext = next && next.startsWith("/") && !(applicant && !next.startsWith("/me")) ? next : result.home;
      window.location.assign(safeNext);
    } catch (err) {
      setError(err instanceof Error ? err.message : "انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split">
      <section className="auth-form-pane">
        <div className="auth-form">
          <Link href="/" className="auth-brand">
            <span className="brand-mark">M</span>
            <strong>millan<span>visa</span></strong>
          </Link>
          <h1>{mode === "register" ? "ثبت‌نام متقاضی" : mode === "forgot" ? "فراموشی رمز" : "ورود به حساب"}</h1>
          <p className="muted">
            {mode === "register"
              ? "حساب متقاضی با نام، موبایل و رمز ساخته می‌شود و به پرونده در سامانه وصل می‌شود."
              : mode === "forgot"
                ? "بازیابی خودکار پیامکی یا ایمیلی هنوز فعال نیست."
                : "با ایمیل یا شماره موبایل و رمز عبور وارد شوید."}
          </p>
          {error ? <div className="banner">{error}</div> : null}
          {notice ? <div className="banner">{notice}</div> : null}
          <form className="grid" onSubmit={submit}>
            {mode === "register" ? (
              <>
                <label className="field">نام<input value={fullName} onChange={(e) => setFullName(e.target.value)} required /></label>
                <label className="field">موبایل<input value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
                <label className="field">ایمیل (اختیاری)<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              </>
            ) : (
              <label className="field">ایمیل یا شماره موبایل<input value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
            )}
            {mode !== "forgot" ? (
              <label className="field">
                رمز عبور
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
              </label>
            ) : null}
            {mode === "login" ? <Link href="/forgot" className="muted">رمز عبور را فراموش کرده‌اید؟</Link> : null}
            <button className="btn" disabled={busy}>{mode === "register" ? "ساخت حساب و ورود" : mode === "forgot" ? "راهنمای بازیابی" : "ورود به حساب کاربری"}</button>
          </form>
          <p className="muted" style={{ marginTop: 24 }}>
            {mode === "login" ? <>حساب ندارید؟ <Link href="/register">ثبت‌نام کنید</Link></> : <Link href="/login">بازگشت به ورود</Link>}
          </p>
        </div>
      </section>
      <aside className="auth-brand-pane">
        <span className="pill">ورود امن با رمز عبور</span>
        <h2>پرونده شما بعد از ورود در دوقلوی دیجیتال دیده می‌شود.</h2>
        <p>کارکنان پس از ورود به میز کار امروز می‌روند. متقاضی به خانه پرونده خودش می‌رود.</p>
      </aside>
    </div>
  );
}
