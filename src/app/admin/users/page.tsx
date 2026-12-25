"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali, toFaDigits } from "@/lib/format";
import { PageHeader } from "@/components/ui";

type User = {
  id: string;
  full_name: string;
  email: string | null;
  role: string;
  active: boolean;
  is_sample: boolean;
  owner?: boolean;
  org_unit_id: string | null;
  last_login_at: string | null;
  last_activity_at: string | null;
  roles: string[];
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<{ id: string; label: string }[]>([]);
  const [units, setUnits] = useState<{ id: string; name: string }[]>([]);
  const [activity, setActivity] = useState<{ actor: string; summary: string; created_at: string }[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ full_name: "", email: "", org_unit_id: "", password: "" });
  const [resetId, setResetId] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [query, setQuery] = useState("");

  async function load() {
    const data = await api<{ users: User[]; roles: { id: string; label: string }[]; units: { id: string; name: string }[]; activity: typeof activity }>("/api/admin/users");
    setUsers(data.users);
    setRoles(data.roles);
    setUnits(data.units);
    setActivity(data.activity);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  const visible = useMemo(() => {
    const needle = query.trim();
    if (!needle) return users;
    return users.filter((user) => `${user.full_name} ${user.email ?? ""} ${user.roles.join(" ")}`.includes(needle));
  }, [users, query]);
  const activeCount = users.filter((user) => user.active).length;
  const blockedCount = users.filter((user) => !user.active).length;
  const adminCount = users.filter((user) => user.owner || user.roles.includes("admin")).length;

  return (
    <div className="grid" style={{ gap: 20 }}>
      <PageHeader title="مدیریت کاربران و نقش‌ها" description="کارمند با رمز اولیه ساخته می‌شود. مدیر می‌تواند رمز را بازنشانی و حساب را فعال یا غیرفعال کند. مالک همیشه مدیر سیستم است." />
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="grid kpis">
        <div className="kpi-tile"><span>کل کاربران</span><strong>{toFaDigits(users.length)}</strong></div>
        <div className="kpi-tile"><span>فعال</span><strong style={{ color: "var(--ok)" }}>{toFaDigits(activeCount)}</strong></div>
        <div className="kpi-tile"><span>مدیر سیستم</span><strong style={{ color: "var(--brand)" }}>{toFaDigits(adminCount)}</strong></div>
        <div className="kpi-tile"><span>غیرفعال</span><strong style={{ color: "var(--hot)" }}>{toFaDigits(blockedCount)}</strong></div>
      </div>
      <div className="card grid">
        <h3>ساخت کارمند</h3>
        <label className="field">نام<input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
        <label className="field">ایمیل<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label className="field">رمز اولیه<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <label className="field">واحد
          <select value={form.org_unit_id} onChange={(e) => setForm({ ...form, org_unit_id: e.target.value })}>
            <option value="">بدون واحد</option>
            {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </label>
        <p className="muted">کاربر دعوت‌شده با نقش فقط مشاهده وارد می‌شود. نقش‌های دیگر را بعد از دعوت از جدول اختصاص دهید.</p>
        <button className="btn" onClick={async () => {
          try {
            await api("/api/admin/users", { method: "POST", body: JSON.stringify(form) });
            setNotice("کارمند ساخته شد. ورود با ایمیل و رمز اولیه انجام می‌شود و تا تعیین نقش فقط مشاهده دارد.");
            setForm({ full_name: "", email: "", org_unit_id: "", password: "" });
            await load();
          } catch (err) { setError(err instanceof Error ? err.message : "دعوت نشد"); }
        }}>ثبت کارمند</button>
      </div>
      <div className="card table-wrap" style={{ borderRadius: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>فهرست اعضای سامانه</h3>
          <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی نام، ایمیل یا نقش" />
        </div>
        <table className="table">
          <thead><tr><th>نام</th><th>نقش‌ها</th><th>واحد</th><th>آخرین ورود</th><th>آخرین فعالیت</th><th>وضعیت</th></tr></thead>
          <tbody>
            {visible.map((user) => (
              <tr key={user.id}>
                <td>{user.full_name} {user.is_sample ? <span className="sample">نمونه</span> : null}<div className="muted">{user.email}</div></td>
                <td>
                  <div className="chips">
                    {roles.map((role) => (
                      <button key={role.id} disabled={user.owner || user.is_sample} className={`chip ${user.roles.includes(role.id) || (user.owner && role.id === "admin") ? "on" : ""}`} onClick={async () => {
                        const next = user.roles.includes(role.id) ? user.roles.filter((id) => id !== role.id) : [...user.roles, role.id];
                        await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: user.id, roles: next.length ? next : ["viewer"] }) });
                        await load();
                      }}>{role.label}</button>
                    ))}
                  </div>
                </td>
                <td>
                  <select disabled={user.is_sample} value={user.org_unit_id ?? ""} onChange={async (e) => { await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: user.id, org_unit_id: e.target.value || null }) }); await load(); }}>
                    <option value="">—</option>
                    {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                  </select>
                </td>
                <td>{formatJalali(user.last_login_at, true)}</td>
                <td>{formatJalali(user.last_activity_at, true)}</td>
                <td>
                  {user.active ? "فعال" : "غیرفعال"}
                  {!user.owner && !user.is_sample ? <button className="btn secondary" onClick={async () => { await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: user.id, active: !user.active }) }); await load(); }}>{user.active ? "غیرفعال" : "فعال"}</button> : null}
                  {!user.is_sample ? <button className="btn secondary" onClick={() => setResetId(user.id)}>بازنشانی رمز</button> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {resetId ? (
        <div className="card grid">
          <h3>بازنشانی رمز</h3>
          <label className="field">رمز تازه<input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} /></label>
          <button className="btn" onClick={async () => {
            await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: resetId, password: resetPassword }) });
            setNotice("رمز بازنشانی شد. نشست‌های قبلی بسته شد.");
            setResetId("");
            setResetPassword("");
          }}>ذخیره رمز</button>
        </div>
      ) : null}
      <div className="card">
        <h3>فعالیت اخیر</h3>
        {activity.map((item, index) => <div key={index} className="muted">{item.actor}: {item.summary} · {formatJalali(item.created_at, true)}</div>)}
      </div>
    </div>
  );
}
