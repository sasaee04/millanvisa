"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Unit = { id: string; name: string; kind: string; parent_id: string | null; manager_staff_id: string | null; manager_name: string | null; notes: string | null; is_sample: boolean };

export default function AdminOrgPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string; org_unit_id: string | null; is_sample: boolean }[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", kind: "team", parent_id: "", manager_staff_id: "" });

  async function load() {
    const data = await api<{ units: Unit[]; staff: typeof staff }>("/api/admin/org");
    setUnits(data.units);
    setStaff(data.staff);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  const kindLabel = (kind: string) => kind === "branch" ? "شعبه" : kind === "unit" ? "واحد" : "تیم";

  return (
    <div className="grid">
      <div className="topbar"><div><h1>ساختار سازمانی</h1><p className="muted">شعبه، تیم و واحد برای دامنه داده و ارجاع کار استفاده می‌شود.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <label className="field">نام<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="field">نوع
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="branch">شعبه</option>
            <option value="team">تیم</option>
            <option value="unit">واحد</option>
          </select>
        </label>
        <label className="field">بالادست
          <select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
            <option value="">—</option>
            {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </label>
        <label className="field">مدیر
          <select value={form.manager_staff_id} onChange={(e) => setForm({ ...form, manager_staff_id: e.target.value })}>
            <option value="">—</option>
            {staff.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}
          </select>
        </label>
        <button className="btn" onClick={async () => { await api("/api/admin/org", { method: "POST", body: JSON.stringify(form) }); setForm({ name: "", kind: "team", parent_id: "", manager_staff_id: "" }); await load(); }}>افزودن</button>
      </div>
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>نوع</th><th>مدیر</th><th>افراد</th><th></th></tr></thead>
          <tbody>
            {units.map((unit) => (
              <tr key={unit.id}>
                <td>{unit.name} {unit.is_sample ? <span className="sample">نمونه</span> : null}</td>
                <td>{kindLabel(unit.kind)}</td>
                <td>
                  <select value={unit.manager_staff_id ?? ""} onChange={async (e) => { await api("/api/admin/org", { method: "PATCH", body: JSON.stringify({ id: unit.id, name: unit.name, kind: unit.kind, parent_id: unit.parent_id, manager_staff_id: e.target.value || null, notes: unit.notes }) }); await load(); }}>
                    <option value="">—</option>
                    {staff.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}
                  </select>
                </td>
                <td>{staff.filter((person) => person.org_unit_id === unit.id).map((person) => person.full_name).join("، ") || "—"}</td>
                <td>{unit.is_sample ? null : <button className="btn secondary" onClick={async () => { await api(`/api/admin/org?id=${unit.id}`, { method: "DELETE" }); await load(); }}>حذف</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
