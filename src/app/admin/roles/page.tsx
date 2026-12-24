"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";

type Role = { id: string; label: string; description: string | null; builtin: boolean; locked: boolean; data_scope: string };
type Grant = { role_id: string; module: string; action: string; allowed: boolean };

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Grant[]>([]);
  const [modules, setModules] = useState<{ id: string; label: string }[]>([]);
  const [actions, setActions] = useState<{ id: string; label: string }[]>([]);
  const [selected, setSelected] = useState("consultant");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState({ id: "", label: "", data_scope: "own" });

  async function load() {
    const data = await api<{ roles: Role[]; permissions: Grant[]; modules: { id: string; label: string }[]; actions: { id: string; label: string }[] }>("/api/admin/roles");
    setRoles(data.roles);
    setPermissions(data.permissions);
    setModules(data.modules);
    setActions(data.actions);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  const role = roles.find((item) => item.id === selected);
  const matrix = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const grant of permissions.filter((item) => item.role_id === selected)) map.set(`${grant.module}:${grant.action}`, grant.allowed);
    return map;
  }, [permissions, selected]);

  function toggle(module: string, action: string) {
    if (role?.locked) return;
    const key = `${module}:${action}`;
    const allowed = !matrix.get(key);
    setPermissions((rows) => {
      const next = rows.filter((item) => !(item.role_id === selected && item.module === module && item.action === action));
      next.push({ role_id: selected, module, action, allowed });
      return next;
    });
  }

  return (
    <div className="grid">
      <div className="topbar"><div><h1>نقش‌ها و دسترسی‌ها</h1><p className="muted">هر API و منو همین ماتریس را سمت سرور چک می‌کند. نقش مدیر سیستم قفل است.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="card grid">
        <h3>نقش سفارشی</h3>
        <label className="field">شناسه لاتین<input value={draft.id} onChange={(e) => setDraft({ ...draft, id: e.target.value })} /></label>
        <label className="field">عنوان<input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></label>
        <button className="btn" onClick={async () => {
          try {
            const created = await api<{ id: string }>("/api/admin/roles", { method: "POST", body: JSON.stringify(draft) });
            setSelected(created.id);
            setNotice("نقش ساخته شد. پیش‌فرض فقط مشاهده داشبورد است.");
            await load();
          } catch (err) { setError(err instanceof Error ? err.message : "ساخته نشد"); }
        }}>ساخت نقش</button>
      </div>
      <div className="chips">
        {roles.map((item) => <button key={item.id} className={`chip ${selected === item.id ? "on" : ""}`} onClick={() => setSelected(item.id)}>{item.label}</button>)}
      </div>
      {role ? <div className="card grid">
        <div className="action-bar">
          <strong>{role.label}</strong>
          <select value={role.data_scope} disabled={role.locked} onChange={async (e) => {
            await api("/api/admin/roles", { method: "PUT", body: JSON.stringify({ id: role.id, data_scope: e.target.value }) });
            await load();
          }}>
            <option value="own">فقط رکوردهای خودش</option>
            <option value="team">تیم / واحد</option>
            <option value="all">همه</option>
          </select>
          <button className="btn" disabled={role.locked} onClick={async () => {
            const grants = modules.flatMap((module) => actions.map((action) => ({ module: module.id, action: action.id, allowed: Boolean(matrix.get(`${module.id}:${action.id}`)) })));
            await api("/api/admin/roles", { method: "PUT", body: JSON.stringify({ id: role.id, data_scope: role.data_scope, grants }) });
            setNotice("دسترسی نقش ذخیره و در گزارش تغییرات ثبت شد.");
            await load();
          }}>ذخیره ماتریس</button>
          <button className="btn secondary" disabled={role.locked || !role.builtin} onClick={async () => { await api("/api/admin/roles", { method: "PUT", body: JSON.stringify({ id: role.id, reset: true }) }); await load(); }}>بازگشت به پیش‌فرض</button>
          <button className="btn secondary" disabled={role.builtin} onClick={async () => { await api(`/api/admin/roles?id=${role.id}`, { method: "DELETE" }); setSelected("viewer"); await load(); }}>حذف نقش</button>
        </div>
        {role.locked ? <p className="muted">مدیر سیستم همیشه همه دسترسی‌ها را دارد و قابل کاهش نیست.</p> : null}
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>ماژول</th>{actions.map((action) => <th key={action.id}>{action.label}</th>)}</tr></thead>
            <tbody>
              {modules.map((module) => (
                <tr key={module.id}>
                  <td>{module.label}</td>
                  {actions.map((action) => (
                    <td key={action.id}>
                      <input type="checkbox" disabled={role.locked} checked={role.locked || Boolean(matrix.get(`${module.id}:${action.id}`))} onChange={() => toggle(module.id, action.id)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div> : null}
    </div>
  );
}
