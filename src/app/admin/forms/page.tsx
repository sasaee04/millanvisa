"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Field = { key: string; label: string; type: string; required?: boolean; validation?: { min?: number; pattern?: string }; options?: string[]; showIf?: { field: string; equals: string } | null };
type Schema = { title?: string; fields?: Field[]; documents?: string[] };
type FormRow = { id: string; form_key: string; title: string; version: number; schema_json: Schema | string; attach_service: string | null; attach_stage: string | null; attach_apply: boolean; is_sample: boolean };

function schemaOf(row: FormRow): Schema {
  return typeof row.schema_json === "string" ? JSON.parse(row.schema_json) as Schema : row.schema_json;
}

export default function AdminFormsPage() {
  const [forms, setForms] = useState<FormRow[]>([]);
  const [catalog, setCatalog] = useState<{ id: string; name: string; process_key: string }[]>([]);
  const [selected, setSelected] = useState<FormRow | null>(null);
  const [schema, setSchema] = useState<Schema>({ title: "", fields: [], documents: [] });
  const [catalogId, setCatalogId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [key, setKey] = useState("");
  const [stages, setStages] = useState<{ id: string; label: string }[]>([]);

  async function load(id?: string) {
    const data = await api<{ forms: FormRow[]; catalog: typeof catalog }>("/api/admin/forms");
    setForms(data.forms);
    setCatalog(data.catalog);
    const flow = await api<{ stages: { id: string; label: string }[] }>("/api/processes").catch(() => ({ stages: [] }));
    setStages(flow.stages ?? []);
    const row = data.forms.find((item) => item.id === (id || selected?.id)) ?? data.forms[0] ?? null;
    setSelected(row);
    if (row) setSchema(schemaOf(row));
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  function setField(index: number, patch: Partial<Field>) {
    setSchema((prev) => ({ ...prev, fields: (prev.fields ?? []).map((field, i) => i === index ? { ...field, ...patch } : field) }));
  }

  return (
    <div className="grid">
      <div className="topbar"><div><h1>فرم‌ساز</h1><p className="muted">فرم را به خدمت کاتالوگ، مرحله فرایند یا صفحه پذیرش وصل کنید.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      {notice ? <div className="banner">{notice}</div> : null}
      <div className="action-bar">
        <input placeholder="عنوان فرم" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input placeholder="کلید لاتین" value={key} onChange={(e) => setKey(e.target.value)} />
        <button className="btn" onClick={async () => { const created = await api<{ id: string }>("/api/admin/forms", { method: "POST", body: JSON.stringify({ title, form_key: key }) }); await load(created.id); }}>ساخت فرم</button>
      </div>
      <div className="chips">
        {forms.map((form) => <button key={form.id} className={`chip ${selected?.id === form.id ? "on" : ""}`} onClick={() => { setSelected(form); setSchema(schemaOf(form)); }}>{form.title}{form.is_sample ? " · نمونه" : ""}</button>)}
      </div>
      {selected ? <div className="card grid">
        <label className="field">عنوان<input value={schema.title ?? ""} onChange={(e) => setSchema({ ...schema, title: e.target.value })} /></label>
        {(schema.fields ?? []).map((field, index) => (
          <div key={index} className="card grid">
            <input value={field.label} onChange={(e) => setField(index, { label: e.target.value })} />
            <input value={field.key} onChange={(e) => setField(index, { key: e.target.value })} />
            <select value={field.type} onChange={(e) => setField(index, { type: e.target.value })}>
              <option value="text">متن</option>
              <option value="textarea">چندخطی</option>
              <option value="number">عدد</option>
              <option value="select">انتخابی</option>
              <option value="date">تاریخ</option>
              <option value="boolean">بله/خیر</option>
            </select>
            <label><input type="checkbox" checked={Boolean(field.required)} onChange={(e) => setField(index, { required: e.target.checked })} /> الزامی</label>
            <input placeholder="الگوی اعتبارسنجی" value={field.validation?.pattern ?? ""} onChange={(e) => setField(index, { validation: { ...field.validation, pattern: e.target.value } })} />
            {field.type === "select" ? <input placeholder="گزینه‌ها با ویرگول" value={(field.options ?? []).join("، ")} onChange={(e) => setField(index, { options: e.target.value.split(/[،,]/).map((item) => item.trim()).filter(Boolean) })} /> : null}
            <input placeholder="نمایش اگر فیلد" value={field.showIf?.field ?? ""} onChange={(e) => setField(index, { showIf: e.target.value ? { field: e.target.value, equals: field.showIf?.equals ?? "" } : null })} />
            <input placeholder="برابر با" value={field.showIf?.equals ?? ""} onChange={(e) => setField(index, { showIf: { field: field.showIf?.field ?? "", equals: e.target.value } })} />
            <button className="btn secondary" onClick={() => setSchema({ ...schema, fields: (schema.fields ?? []).filter((_, i) => i !== index) })}>حذف فیلد</button>
          </div>
        ))}
        <button className="btn secondary" onClick={() => setSchema({ ...schema, fields: [...(schema.fields ?? []), { key: `field_${(schema.fields ?? []).length + 1}`, label: "فیلد جدید", type: "text", required: false, options: [], showIf: null }] })}>افزودن فیلد</button>
        <label className="field">اتصال به خدمت کاتالوگ
          <select value={catalogId} onChange={(e) => setCatalogId(e.target.value)}>
            <option value="">بدون تغییر اتصال</option>
            {catalog.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="field">اتصال به مرحله فرایند
          <select value={selected.attach_stage ?? ""} onChange={(e) => setSelected({ ...selected, attach_stage: e.target.value || null })}>
            <option value="">بدون مرحله</option>
            {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={Boolean(selected.attach_apply)} onChange={(e) => setSelected({ ...selected, attach_apply: e.target.checked })} /> استفاده در پذیرش عمومی</label>
        <button className="btn" onClick={async () => {
          await api("/api/admin/forms", { method: "PUT", body: JSON.stringify({ id: selected.id, schema, attach_apply: selected.attach_apply, attach_stage: selected.attach_stage, attach_service: catalog.find((item) => item.id === catalogId)?.process_key ?? selected.attach_service, catalog_id: catalogId || null }) });
          setNotice("فرم ذخیره شد.");
          await load(selected.id);
        }}>ذخیره فرم</button>
      </div> : null}
    </div>
  );
}
