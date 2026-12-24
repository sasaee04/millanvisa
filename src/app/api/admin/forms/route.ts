import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { writeAudit } from "@/lib/audit";

type Field = {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  validation?: { min?: number; max?: number; pattern?: string };
  options?: string[];
  showIf?: { field: string; equals: string } | null;
};

type Schema = { title?: string; fields?: Field[]; documents?: string[] };

function validate(schema: Schema) {
  if (!schema.title?.trim()) return "عنوان فرم لازم است";
  const keys = new Set<string>();
  for (const field of schema.fields ?? []) {
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,60}$/.test(field.key)) return `کلید فیلد ${field.key || field.label} نامعتبر است`;
    if (keys.has(field.key)) return `کلید ${field.key} تکراری است`;
    keys.add(field.key);
    if (field.type === "select" && !(field.options ?? []).filter(Boolean).length) return `برای ${field.label} گزینه لازم است`;
  }
  return null;
}

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const forms = await sql("select * from form_defs order by title");
    const catalog = await sql("select id, name, process_key, form_id from service_catalog order by name");
    return json({ forms, catalog });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as { form_key?: string; title?: string } | null;
    const key = String(body?.form_key ?? "").trim().toLowerCase();
    const title = String(body?.title ?? "").trim();
    if (!title || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(key)) return json({ error: "عنوان و کلید فرم لازم است" }, 400);
    const exists = await sqlOne<{ id: string }>("select id from form_defs where form_key = $1", [key]);
    if (exists) return json({ error: "این کلید فرم تکراری است" }, 409);
    const schema = {
      title,
      fields: [{ key: "applicant_name", label: "نام متقاضی", type: "text", required: true, validation: {}, options: [], showIf: null }],
      documents: [],
    };
    const id = randomUUID();
    await sql(
      `insert into form_defs (id, form_key, title, version, schema_json, updated_by) values ($1,$2,$3,1,$4::jsonb,$5)`,
      [id, key, title, JSON.stringify(schema), staffActor(staff)],
    );
    await sql(`insert into form_versions (id, form_id, version, schema_json, created_by) values ($1,$2,1,$3::jsonb,$4)`, [
      randomUUID(),
      id,
      JSON.stringify(schema),
      staffActor(staff),
    ]);
    await writeAudit({ actor: staffActor(staff), action: "create", entity: "form_defs", entityId: id, summary: `فرم ${title} ساخته شد` });
    return json({ id }, 201);
  });
}

export async function PUT(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      schema?: Schema;
      attach_service?: string | null;
      attach_stage?: string | null;
      attach_apply?: boolean;
      catalog_id?: string | null;
    } | null;
    if (!body?.id || !body.schema) return json({ error: "فرم لازم است" }, 400);
    const error = validate(body.schema);
    if (error) return json({ error }, 400);
    const form = await sqlOne<{ id: string; version: number; form_key: string; attach_service: string | null; attach_stage: string | null }>(
      "select id, version, form_key, attach_service, attach_stage from form_defs where id = $1",
      [body.id],
    );
    if (!form) return json({ error: "فرم پیدا نشد" }, 404);
    const version = form.version + 1;
    await sql(
      `update form_defs set title = $1, version = $2, schema_json = $3::jsonb, attach_service = $4, attach_stage = $5, attach_apply = $6, updated_at = now(), updated_by = $7
       where id = $8`,
      [
        body.schema.title,
        version,
        JSON.stringify(body.schema),
        body.attach_service === undefined ? form.attach_service : body.attach_service || null,
        body.attach_stage === undefined ? form.attach_stage : body.attach_stage || null,
        Boolean(body.attach_apply),
        staffActor(staff),
        form.id,
      ],
    );
    await sql(`insert into form_versions (id, form_id, version, schema_json, created_by) values ($1,$2,$3,$4::jsonb,$5)`, [
      randomUUID(),
      form.id,
      version,
      JSON.stringify(body.schema),
      staffActor(staff),
    ]);
    if (body.catalog_id) {
      const fields = (body.schema.fields ?? []).map((field) => ({
        key: field.key,
        label: field.label,
        type: field.type,
        required: Boolean(field.required),
        validation: field.validation ?? {},
        options: field.options ?? [],
        showIf: field.showIf ?? null,
      }));
      await sql("update service_catalog set form_id = $1, form_schema = $2::jsonb where id = $3", [
        form.id,
        JSON.stringify({ fields, title: body.schema.title, documents: body.schema.documents ?? [] }),
        body.catalog_id,
      ]);
    }
    await writeAudit({ actor: staffActor(staff), action: "update", entity: "form_defs", entityId: form.id, summary: `فرم نسخه ${version} ذخیره شد` });
    return json({ ok: true, version });
  });
}

export async function DELETE(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const linked = await sqlOne<{ id: string }>("select id from service_catalog where form_id = $1", [id]);
    if (linked) return json({ error: "فرم به خدمت کاتالوگ وصل است" }, 409);
    await sql("delete from form_defs where id = $1 and is_sample = false", [id]);
    await writeAudit({ actor: staffActor(staff), action: "delete", entity: "form_defs", entityId: id, summary: "فرم حذف شد" });
    return json({ ok: true });
  });
}
