import Link from "next/link";

export default function WelcomePage() {
  return (
    <div className="welcome-page">
      <div className="welcome-glow" style={{ top: -120, right: -80, width: 420, height: 420, background: "rgba(37,99,235,.28)" }} />
      <div className="welcome-glow" style={{ top: "30%", left: -120, width: 480, height: 480, background: "rgba(79,70,229,.28)" }} />
      <div className="welcome-glow" style={{ bottom: -120, right: "25%", width: 380, height: 380, background: "rgba(245,158,11,.16)" }} />
      <div className="welcome-grid" />
      <header style={{ position: "relative", zIndex: 2, maxWidth: 1120, margin: "0 auto", padding: "0 24px", minHeight: 96, display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="brand-mark" style={{ width: 48, height: 48, borderRadius: 16, background: "linear-gradient(135deg,#4f46e5,#7c3aed,#f59e0b)" }}>M</span>
          <strong style={{ fontSize: 24 }}>millan<span style={{ color: "#818cf8" }}>visa</span></strong>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Link href="/" style={{ color: "#cbd5e1", fontSize: 14, fontWeight: 600 }}>ورود به میز کار</Link>
          <Link href="/apply" className="btn">شروع درخواست</Link>
        </div>
      </header>
      <main style={{ position: "relative", zIndex: 2, maxWidth: 860, margin: "0 auto", padding: "48px 24px 32px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 999, border: "1px solid rgba(99,102,241,.3)", color: "#c7d2fe", fontSize: 12, fontWeight: 700, background: "rgba(99,102,241,.1)" }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: "#34d399" }} />
          مشاوره مهاجرت با پیگیری پرونده
        </div>
        <h1 style={{ fontSize: "clamp(36px, 6vw, 64px)", lineHeight: 1.25, margin: "20px 0", fontWeight: 900 }}>
          مسیر ویزا را با پرونده واقعی دنبال کنید
        </h1>
        <p style={{ color: "#cbd5e1", maxWidth: 640, margin: "0 auto", lineHeight: 1.9, fontWeight: 300 }}>
          درخواست را ثبت کنید، کد رهگیری بگیرید و مرحله را فقط با نام کوچک پیگیری کنید. صدور ویزا تضمین نمی‌شود.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 28 }}>
          <Link href="/apply" className="btn">ثبت درخواست</Link>
          <Link href="/assessment" className="btn secondary" style={{ color: "#fff", borderColor: "#334155" }}>ارزیابی اولیه</Link>
          <Link href="/track" className="btn secondary" style={{ color: "#fff", borderColor: "#334155" }}>پیگیری</Link>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 40, textAlign: "right" }}>
          <Link href="/pricing" className="card" style={{ background: "rgba(15,23,42,.72)", color: "#fff", borderColor: "#1e293b" }}><strong>هزینه‌ها</strong><div className="muted">از فهرست قیمت ثبت‌شده</div></Link>
          <Link href="/countries" className="card" style={{ background: "rgba(15,23,42,.72)", color: "#fff", borderColor: "#1e293b" }}><strong>کشورها</strong><div className="muted">راهنمای دانش ثبت‌شده</div></Link>
          <Link href="/contact" className="card" style={{ background: "rgba(15,23,42,.72)", color: "#fff", borderColor: "#1e293b" }}><strong>تماس</strong><div className="muted">پیام برای دفتر</div></Link>
        </div>
      </main>
      <footer style={{ position: "relative", zIndex: 2, textAlign: "center", color: "#64748b", fontSize: 12, padding: 24, borderTop: "1px solid #0f172a" }}>
        میلان ویزا · اطلاعات پیگیری عمومی محدود است
      </footer>
    </div>
  );
}
