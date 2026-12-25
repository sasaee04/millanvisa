import { randomBytes, randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { nextLifecycleStage, publicTrackView } from "./crm_intelligence";
import { normalizePhone, fromFaDigits, todayJalali } from "./format";
import { nextLeadCode, addActivity, getLead } from "./queries";
import { writeAudit } from "./audit";
import { labelOf, STAGES } from "./catalog";

export type CatalogRow = {
  id: string;
  process_key: string;
  service: string;
  country: string;
  name: string;
  description: string | null;
  form_schema: { fields?: { key: string; label: string; type: string; required?: boolean }[] } | string;
  bpmn_process_key: string;
  active: boolean;
  is_sample: boolean;
};

function schemaOf(row: CatalogRow) {
  if (typeof row.form_schema === "string") return JSON.parse(row.form_schema) as CatalogRow["form_schema"];
  return row.form_schema;
}

export function canonicalPhone(value: string) {
  let phone = normalizePhone(fromFaDigits(value));
  if (phone.startsWith("+98")) phone = `0${phone.slice(3)}`;
  if (phone.startsWith("0098")) phone = `0${phone.slice(4)}`;
  if (phone.startsWith("98") && phone.length === 12) phone = `0${phone.slice(2)}`;
  return phone;
}

async function applyFormSchema(processKey: string, fallback: CatalogRow["form_schema"]) {
  const form = await sqlOne<{ schema_json: { title?: string; fields?: { key: string; label: string; type: string; required?: boolean; options?: string[]; showIf?: { field: string; equals: string } | null; validation?: { pattern?: string } }[] } | string }>(
    `select schema_json from form_defs
     where attach_apply = true and (attach_service = $1 or attach_service is null)
     order by case when attach_service = $1 then 0 else 1 end, updated_at desc
     limit 1`,
    [processKey],
  ).catch(() => null);
  if (!form) return fallback;
  const schema = typeof form.schema_json === "string" ? JSON.parse(form.schema_json) as { fields?: unknown[] } : form.schema_json;
  return schema?.fields ? { fields: schema.fields as NonNullable<Exclude<CatalogRow["form_schema"], string>["fields"]> } : fallback;
}

export async function listCatalog(activeOnly = true) {
  const rows = activeOnly
    ? await sql<CatalogRow>("select * from service_catalog where active = true order by name")
    : await sql<CatalogRow>("select * from service_catalog order by name");
  const out = [];
  for (const row of rows) out.push({ ...row, form_schema: await applyFormSchema(row.process_key, schemaOf(row)) });
  return out;
}

export async function getCatalogByKey(processKey: string) {
  const row = await sqlOne<CatalogRow>("select * from service_catalog where process_key = $1 and active = true", [processKey]);
  if (!row) return null;
  return { ...row, form_schema: await applyFormSchema(row.process_key, schemaOf(row)) };
}

const TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomTrackingSuffix(length = 8) {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += TRACKING_ALPHABET[bytes[i]! % TRACKING_ALPHABET.length];
  return out;
}

export function canonicalTrackingCode(code: string) {
  const tracking = fromFaDigits(code).trim().toUpperCase();
  return /^REQ-\d{4}-[A-Z0-9]{4,16}$/.test(tracking) ? tracking : null;
}

async function nextTrackingCode() {
  const year = todayJalali().slice(0, 4).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const patternRow = await sqlOne<{ numbering: { tracking?: string } | string | null }>("select numbering from app_settings where id = 1").catch(() => null);
  const numbering = typeof patternRow?.numbering === "string" ? JSON.parse(patternRow.numbering) as { tracking?: string } : patternRow?.numbering;
  const pattern = numbering?.tracking || "REQ-{year}-{n}";
  const prefix = pattern.replace("{year}", year).replace("{n}", "");
  for (let i = 0; i < 20; i++) {
    const code = `${prefix}${randomTrackingSuffix()}`;
    const exists = await sqlOne<{ id: string }>("select id from service_requests where tracking_code = $1", [code]);
    if (!exists) return code;
  }
  return `${prefix}${randomTrackingSuffix(12)}`;
}

export async function applyForService(input: {
  fullName: string;
  mobile: string;
  email?: string | null;
  processKey: string;
  formData: Record<string, unknown>;
}) {
  const catalog = await getCatalogByKey(input.processKey);
  if (!catalog) return { ok: false as const, error: "خدمت انتخاب‌شده پیدا نشد", status: 404 };
  const name = input.fullName.trim().replace(/\s+/g, " ").slice(0, 120);
  const mobile = canonicalPhone(input.mobile);
  const email = (input.email ?? "").trim().toLowerCase().slice(0, 160) || null;
  if (name.length < 2) return { ok: false as const, error: "نام لازم است", status: 400 };
  if (!/^09\d{9}$/.test(mobile)) return { ok: false as const, error: "شماره همراه نامعتبر است", status: 400 };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false as const, error: "ایمیل نامعتبر است", status: 400 };

  const fields = (schemaOf(catalog) as { fields?: { key: string; required?: boolean; validation?: { pattern?: string }; showIf?: { field: string; equals: string } | null }[] }).fields ?? [];
  const form: Record<string, string> = {};
  for (const field of fields) {
    if (field.showIf?.field && String(input.formData[field.showIf.field] ?? "") !== field.showIf.equals) continue;
    const value = String(input.formData[field.key] ?? "").trim().slice(0, 400);
    if (field.required && !value) return { ok: false as const, error: `فیلد ${(field as { label?: string }).label ?? field.key} لازم است`, status: 400 };
    if (value && field.validation?.pattern) {
      try {
        if (!new RegExp(field.validation.pattern).test(value)) return { ok: false as const, error: `مقدار ${(field as { label?: string }).label ?? field.key} معتبر نیست`, status: 400 };
      } catch {
        return { ok: false as const, error: "الگوی اعتبارسنجی فرم نامعتبر است", status: 400 };
      }
    }
    if (value) form[field.key] = value;
  }

  let lead = await sqlOne<{ id: string; lifecycle_stage: string | null }>(
    "select id, lifecycle_stage from leads where phone = $1 order by created_at asc limit 1",
    [mobile],
  );
  let created = false;
  if (!lead) {
    const id = randomUUID();
    const code = await nextLeadCode();
    await sql(
      `insert into leads (id, code, full_name, phone, email, source, service, country, stage, notes, lifecycle_stage, is_sample)
       values ($1,$2,$3,$4,$5,'form',$6,$7,'new',$8,'applicant',false)`,
      [id, code, name, mobile, email, catalog.service, catalog.country, form.notes ?? "ثبت از فرم پذیرش خدمت"],
    );
    lead = { id, lifecycle_stage: "applicant" };
    created = true;
    await addActivity({ leadId: id, actor: "پذیرش عمومی", kind: "intake", summary: `درخواست ${catalog.name} ثبت شد` });
  } else if ((lead.lifecycle_stage ?? "lead") === "lead") {
    await sql("update leads set lifecycle_stage = 'applicant', updated_at = now() where id = $1", [lead.id]);
  }

  const tracking = await nextTrackingCode();
  const requestId = randomUUID();
  await sql(
    `insert into service_requests (id, tracking_code, lead_id, catalog_id, process_key, process_name, status, stage_label, form_data, is_sample)
     values ($1,$2,$3,$4,$5,$6,'submitted','ثبت شده',$7,false)`,
    [requestId, tracking, lead.id, catalog.id, catalog.process_key, catalog.name, JSON.stringify(form)],
  );
  await writeAudit({
    actor: "پذیرش عمومی",
    action: "apply",
    entity: "service_requests",
    entityId: requestId,
    summary: `درخواست ${tracking} ثبت شد`,
  });
  const account = await sqlOne<{ id: string }>("select id from app_accounts where phone = $1 and kind = 'applicant'", [mobile]).catch(() => null);
  if (account) {
    const { openCaseForLead } = await import("./case_open");
    await openCaseForLead(lead.id, "پذیرش عمومی");
  }
  return {
    ok: true as const,
    tracking_code: tracking,
    customer_created: created,
    process_name: catalog.name,
    message: `درخواست «${catalog.name}» با کد رهگیری ${tracking} ثبت شد.`,
  };
}

export async function trackRequest(code: string) {
  const tracking = canonicalTrackingCode(code);
  if (!tracking) return null;
  const row = await sqlOne<{ tracking_code: string; stage_label: string; status: string; lead_id: string | null; process_name: string }>(
    "select tracking_code, stage_label, status, lead_id, process_name from service_requests where upper(tracking_code) = $1",
    [tracking],
  );
  if (!row) return null;
  const lead = row.lead_id ? await getLead(row.lead_id) : null;
  const stage = lead ? labelOf(STAGES, lead.stage) : row.stage_label;
  const statusLabel = row.status === "submitted" ? "ثبت شده" : row.status === "completed" ? "انجام شده" : "در حال بررسی";
  return {
    ...publicTrackView({
      trackingCode: row.tracking_code,
      fullName: lead?.full_name ?? "متقاضی",
      stageLabel: stage,
      statusLabel,
    }),
    service: row.process_name,
  };
}

export async function convertLead(leadId: string, target?: "applicant" | "customer", actor = "کارشناس") {
  const lead = await getLead(leadId);
  if (!lead) return { ok: false as const, error: "سرنخ پیدا نشد" };
  const current = lead.lifecycle_stage === "applicant" || lead.lifecycle_stage === "customer" ? lead.lifecycle_stage : "lead";
  const next = nextLifecycleStage(current, target);
  if (!next) return { ok: false as const, error: "امکان تبدیل به مرحله قبلی وجود ندارد" };
  await sql(
    `update leads
     set lifecycle_stage = $1,
         converted_at = case when $1 = 'customer' then coalesce(converted_at, now()) else converted_at end,
         updated_at = now()
     where id = $2`,
    [next, leadId],
  );
  if (lead.contact_id) {
    await sql(
      `update contacts set lifecycle_stage = $1, converted_at = case when $1 = 'customer' then coalesce(converted_at, now()) else converted_at end where id = $2`,
      [next, lead.contact_id],
    );
  }
  const stageFa = { lead: "سرنخ", applicant: "متقاضی", customer: "مشتری" } as const;
  await addActivity({ leadId, actor, kind: "convert", summary: `چرخه مخاطب از ${stageFa[current]} به ${stageFa[next]} تبدیل شد` });
  await writeAudit({ actor, action: "convert", entity: "leads", entityId: leadId, summary: `تبدیل به ${stageFa[next]}` });
  return { ok: true as const, lifecycle_stage: next, previous_stage: current };
}
