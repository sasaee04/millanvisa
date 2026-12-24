"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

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
  const [form, setForm] = useState({ full_name: "", email: "", org_unit_id: "" });

  async function load() {
    const data = await api<{ users: User[]; roles: { id: string; label: string }[]; units: { id: string; name: string }[]; activity: typeof activity }>("/api/admin/users");
    setUsers(data.users);
    setRoles(data.roles);
    setUnits(data.units);
    setActivity(data.activity);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  return (
    <div className="grid">
      <div className="topbar"><div><h1>کاربران</h1><p className="muted">دعوت با ایمیل. کاربر تازه‌وارد تا تعیین نقش فقط مشاهده دارد. مالک همیشه مدیر سیستم است.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="card grid">
        <h3>دعوت کاربر</h3>
        <label className="field">نام<input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
        <label className="field">ایمیل<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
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
            setNotice("دعوت ثبت شد. ورود با همان ایمیل در Grok Bot انجام می‌شود و تا تعیین نقش فقط مشاهده دارد.");
            setForm({ full_name: "", email: "", org_unit_id: "" });
            await load();
          } catch (err) { setError(err instanceof Error ? err.message : "دعوت نشد"); }
        }}>ثبت دعوت</button>
      </div>
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>نقش‌ها</th><th>واحد</th><th>آخرین ورود</th><th>آخرین فعالیت</th><th>وضعیت</th></tr></thead>
          <tbody>
            {users.map((user) => (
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3>فعالیت اخیر</h3>
        {activity.map((item, index) => <div key={index} className="muted">{item.actor}: {item.summary} · {formatJalali(item.created_at, true)}</div>)}
      </div>
    </div>
  );
}
