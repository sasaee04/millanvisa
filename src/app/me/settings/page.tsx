"use client";

import { api } from "@/lib/client";

export default function ApplicantSettingsPage() {
  return (
    <div className="grid">
      <div className="page-head">
        <div>
          <h1>تنظیمات حساب</h1>
          <p className="muted">خروج از حساب متقاضی. برای تغییر رمز با پشتیبانی تماس بگیرید.</p>
        </div>
      </div>
      <div className="card">
        <button className="btn" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); window.location.assign("/login"); }}>خروج</button>
      </div>
    </div>
  );
}
