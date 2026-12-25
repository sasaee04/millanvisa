import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { writeAudit } from "./audit";
import {
  ACTIONS,
  AREA_MODULES,
  BUILTIN_ROLES,
  DEFAULT_GRANTS,
  DEFAULT_STAGES,
  DEFAULT_TRANSITIONS,
  MODULES,
  menusFor,
  methodAction,
  stagesToBpmn,
  type ActionId,
  type ModuleId,
  type ProcessStage,
} from "./access_catalog";
import { currentAccess, type DataScope, type EffectiveAccess } from "./access_context";

export type { EffectiveAccess, DataScope };

let seeded = false;

function parseJson<T>(value: T | string | null | undefined, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value;
}

export async function ensureAdminSeed() {
  if (seeded) return;
  for (const role of BUILTIN_ROLES) {
    await sql(
      `insert into access_roles (id, label, description, builtin, locked, data_scope)
       values ($1,$2,$3,true,$4,$5)
       on conflict (id) do nothing`,
      [role.id, role.label, role.description, role.locked, role.scope],
    );
    const existing = await sqlOne<{ n: number }>("select count(*)::int as n from role_permissions where role_id = $1", [role.id]);
    if ((existing?.n ?? 0) === 0) await writeDefaultGrants(role.id);
    else await backfillMissingGrants(role.id);
  }

  const staff = await sql<{ id: string; role: string }>("select id, role from staff_members");
  for (const row of staff) {
    const roleId = row.role || "viewer";
    const known = await sqlOne<{ id: string }>("select id from access_roles where id = $1", [roleId]);
    if (!known) continue;
    await sql(
      `insert into staff_role_assignments (staff_id, role_id) values ($1,$2) on conflict do nothing`,
      [row.id, roleId],
    );
  }

  const orgCount = await sqlOne<{ n: number }>("select count(*)::int as n from org_units");
  if ((orgCount?.n ?? 0) === 0) {
    const hq = "66666666-6666-4666-8666-000000000001";
    const sales = "66666666-6666-4666-8666-000000000002";
    const ops = "66666666-6666-4666-8666-000000000003";
    const finance = "66666666-6666-4666-8666-000000000004";
    await sql(
      `insert into org_units (id, name, kind, parent_id, manager_staff_id, notes, is_sample) values
       ($1,'دفتر مرکزی تهران','branch',null,'aaaaaaaa-aaaa-4aaa-8aaa-000000000001','شعبه اصلی — نمونه',true),
       ($2,'تیم فروش','team',$1,'aaaaaaaa-aaaa-4aaa-8aaa-000000000002','فروش و مشاوره — نمونه',true),
       ($3,'واحد پرونده','unit',$1,'aaaaaaaa-aaaa-4aaa-8aaa-000000000003','مدارک و سفارت — نمونه',true),
       ($4,'واحد مالی','unit',$1,'aaaaaaaa-aaaa-4aaa-8aaa-000000000006','حسابداری — نمونه',true)`,
      [hq, sales, ops, finance],
    );
    await sql("update staff_members set org_unit_id = $1 where id in ('aaaaaaaa-aaaa-4aaa-8aaa-000000000002','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','aaaaaaaa-aaaa-4aaa-8aaa-000000000004','aaaaaaaa-aaaa-4aaa-8aaa-000000000005')", [sales]);
    await sql("update staff_members set org_unit_id = $1 where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000006'", [finance]);
    await sql("update staff_members set org_unit_id = $1 where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001'", [hq]);
  }

  const process = await sqlOne<{ id: string }>("select id from process_defs where process_key = 'lead-to-customer'");
  if (!process) {
    const processId = "77777777-7777-4777-8777-000000000001";
    const versionId = "77777777-7777-4777-8777-000000000011";
    const xml = stagesToBpmn("lead-to-customer", "سرنخ تا مشتری", DEFAULT_STAGES);
    await sql(
      `insert into process_defs (id, process_key, name, description, is_default, published_version, draft_version, is_sample)
       values ($1,'lead-to-customer','سرنخ تا مشتری','فرایند پیش‌فرض ۱۰ مرحله‌ای میلان ویزا',true,1,1,true)`,
      [processId],
    );
    await sql(
      `insert into process_versions (id, process_id, version, status, stages, transitions, bpmn_xml, note, created_by, published_at)
       values ($1,$2,1,'published',$3::jsonb,$4::jsonb,$5,'نسخه پیش‌فرض منتشرشده','سامانه',now())`,
      [versionId, processId, JSON.stringify(DEFAULT_STAGES), JSON.stringify(DEFAULT_TRANSITIONS), xml],
    );
    await sql("update service_catalog set process_def_id = $1 where process_def_id is null", [processId]);
  }

  const formCount = await sqlOne<{ n: number }>("select count(*)::int as n from form_defs");
  if ((formCount?.n ?? 0) === 0) {
    const catalogs = await sql<{ id: string; process_key: string; name: string; form_schema: unknown }>(
      "select id, process_key, name, form_schema from service_catalog",
    );
    for (const catalog of catalogs) {
      const schema = parseJson<{ fields?: { key: string; label: string; type: string; required?: boolean }[] }>(
        catalog.form_schema as { fields?: { key: string; label: string; type: string; required?: boolean }[] },
        { fields: [] },
      );
      const formId = randomUUID();
      const formKey = `apply-${catalog.process_key}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 80);
      const builder = {
        title: `پذیرش ${catalog.name}`,
        fields: (schema.fields ?? []).map((field) => ({
          key: field.key,
          label: field.label,
          type: field.type === "textarea" ? "textarea" : "text",
          required: Boolean(field.required),
          validation: {},
          options: [],
          showIf: null,
        })),
        documents: [],
      };
      await sql(
        `insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_apply, is_sample, updated_by)
         values ($1,$2,$3,1,$4::jsonb,$5,true,true,'سامانه')
         on conflict (form_key) do nothing`,
        [formId, formKey, builder.title, JSON.stringify(builder), catalog.process_key],
      );
      const saved = await sqlOne<{ id: string }>("select id from form_defs where form_key = $1", [formKey]);
      if (saved) {
        await sql("update service_catalog set form_id = $1 where id = $2", [saved.id, catalog.id]);
        await sql(
          `insert into form_versions (id, form_id, version, schema_json, created_by) values ($1,$2,1,$3::jsonb,'سامانه') on conflict do nothing`,
          [randomUUID(), saved.id, JSON.stringify(builder)],
        );
      }
    }
    const extra = [
      {
        key: "consultation",
        title: "فرم مشاوره",
        fields: [
          { key: "goal", label: "هدف سفر یا اقامت", type: "text", required: true },
          { key: "budget", label: "بودجه تقریبی", type: "text", required: false },
          { key: "notes", label: "توضیح مشاور", type: "textarea", required: false },
        ],
      },
      {
        key: "documents-check",
        title: "چک مدارک مرحله مدارک",
        fields: [
          { key: "passport_ok", label: "پاسپورت کامل است", type: "boolean", required: true },
          { key: "missing", label: "مدارک ناقص", type: "textarea", required: false },
        ],
      },
    ];
    for (const item of extra) {
      const formId = randomUUID();
      const schema = {
        title: item.title,
        fields: item.fields.map((field) => ({ ...field, validation: {}, options: [], showIf: null })),
        documents: [],
      };
      await sql(
        `insert into form_defs (id, form_key, title, version, schema_json, attach_stage, is_sample, updated_by)
         values ($1,$2,$3,1,$4::jsonb,$5,true,'سامانه') on conflict (form_key) do nothing`,
        [formId, item.key, item.title, JSON.stringify(schema), item.key === "consultation" ? "consultation" : "documents"],
      );
    }
  }

  const cardCount = await sqlOne<{ n: number }>("select count(*)::int as n from service_cards");
  if ((cardCount?.n ?? 0) === 0) {
    const processId = (await sqlOne<{ id: string }>("select id from process_defs where process_key = 'lead-to-customer'"))?.id ?? null;
    const catalogs = await sql<{ id: string; name: string }>("select id, name from service_catalog order by name");
    for (const catalog of catalogs) {
      const cardId = randomUUID();
      await sql(
        `insert into service_cards (id, process_id, catalog_id, title, goal, sipoc, steps, roles, documents, kpis, risks, tariff, sla, status, is_sample, updated_by)
         values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13,'published',true,'سامانه')`,
        [
          cardId,
          processId,
          catalog.id,
          `شناسنامه ${catalog.name}`,
          `پذیرش و پیگیری ${catalog.name} تا نتیجه پرونده. صدور ویزا تضمین نمی‌شود.`,
          JSON.stringify({
            suppliers: "متقاضی، کارفرما، بانک",
            inputs: "هویت، مدارک مالی، سوابق سفر",
            process: "سرنخ تا مشتری",
            outputs: "پرونده آماده بررسی سفارت",
            customers: "متقاضی و خانواده",
          }),
          JSON.stringify(DEFAULT_STAGES.map((stage) => stage.label)),
          JSON.stringify(["مشاور", "مدیر فروش", "کارشناس مدارک"]),
          JSON.stringify(["پاسپورت", "عکس", "مدارک مالی"]),
          JSON.stringify(["زمان اولین پاسخ", "رعایت SLA مرحله", "نرخ برگشت مدرک"]),
          JSON.stringify(["نقص مدرک", "تغییر شرایط سفارت", "تأخیر وقت"]),
          "[توسط مدیر تعیین شود]",
          "اولین پاسخ ۴ ساعت؛ هر مرحله مطابق تعریف فرایند",
        ],
      );
      await sql(
        `insert into document_archive (id, card_id, title, kind, body, is_sample, created_by)
         values ($1,$2,$3,'card',$4,true,'سامانه')`,
        [randomUUID(), cardId, `بایگانی شناسنامه ${catalog.name}`, `نسخه نمونه شناسنامه ${catalog.name}`],
      );
    }
  }

  const dueCount = await sqlOne<{ n: number }>("select count(*)::int as n from legal_dues");
  if ((dueCount?.n ?? 0) === 0) {
    const leads = await sql<{ id: string; full_name: string }>(
      "select id, full_name from leads where is_sample = true order by created_at asc limit 4",
    );
    const kinds = [
      { kind: "passport", title: "انقضای پاسپورت", days: 40 },
      { kind: "visa", title: "انقضای ویزا", days: 25 },
      { kind: "residency", title: "تمدید اقامت", days: 55 },
      { kind: "passport", title: "انقضای پاسپورت همراه", days: 18 },
    ];
    for (let i = 0; i < leads.length; i++) {
      const item = kinds[i] ?? kinds[0];
      await sql(
        `insert into legal_dues (id, lead_id, kind, title, due_at, status, notes, is_sample)
         values ($1,$2,$3,$4, now() + ($5 || ' days')::interval, 'open', $6, true)`,
        [randomUUID(), leads[i].id, item.kind, `${item.title} — ${leads[i].full_name}`, String(item.days), "سررسید نمونه برای رادار ۶۰ روزه"],
      );
    }
  }

  const taskCount = await sqlOne<{ n: number }>("select count(*)::int as n from cartable_tasks");
  if ((taskCount?.n ?? 0) === 0) {
    const lead = await sqlOne<{ id: string; full_name: string; stage: string }>(
      "select id, full_name, stage from leads where is_sample = true order by created_at asc limit 1",
    );
    if (lead) {
      const taskId = "88888888-8888-4888-8888-000000000001";
      await sql(
        `insert into cartable_tasks (id, title, process_key, stage_id, lead_id, role_id, status, due_at, is_sample)
         values ($1,$2,'lead-to-customer',$3,$4,'consultant','open', now() + interval '1 day', true)`,
        [taskId, `پیگیری مرحله ${lead.full_name.replace(/\s*نمونه\s*/g, " ").trim()}`, lead.stage, lead.id],
      );
      await sql(
        `insert into cartable_events (id, task_id, actor, action, note) values ($1,$2,'سامانه','created','کارتابل نمونه ساخته شد')`,
        [randomUUID(), taskId],
      );
    }
  }

  await sql(
    `update app_settings set
       company_name = coalesce(company_name, 'میلان ویزا'),
       work_hours = coalesce(work_hours, '{"sat":"09:00-17:00","sun":"09:00-17:00","mon":"09:00-17:00","tue":"09:00-17:00","wed":"09:00-17:00","thu":"09:00-13:00","fri":"تعطیل"}'::jsonb),
       holidays = coalesce(holidays, '[{"date":"1405/10/01","title":"آغاز سال نو میلادی — نمونه"}]'::jsonb),
       numbering = coalesce(numbering, '{"lead":"MV-L-{n}","case":"MV-{n}","invoice":"INV-{n}","tracking":"REQ-{year}-{n}"}'::jsonb),
       notify_templates = coalesce(notify_templates, '{"due":"یادآوری سررسید {title} برای {name}. ارسال فقط پس از تأیید کارشناس.","stage":"پرونده {name} به مرحله {stage} رسید."}'::jsonb),
       report_widgets = coalesce(report_widgets, '["sla","bottleneck","returns","workload","trend"]'::jsonb)
     where id = 1`,
  );

  await sql("update cartable_tasks set title = replace(title, ' — نمونه', '') where is_sample = true and title like '%— نمونه%'");
  await sql("delete from staff_role_assignments where staff_id in (select id from staff_members where email = 'limited.reports@example.com' or email like 'limited_%@example.com')");
  await sql("delete from staff_members where email in ('limited.reports@example.com', 'invite.scope@example.com') or email like 'limited_%@example.com'");
  await sql("delete from access_roles where id = 'limited_reports' or id like 'limited_%'");

  seeded = true;
}

export async function recordInScope(input: { assigneeId?: string | null; ownerName?: string | null }) {
  const access = currentAccess();
  if (!access || access.owner || access.adminPanel || access.dataScope === "all") return true;
  if (access.dataScope === "team" && access.orgUnitId) {
    if (!input.assigneeId) return true;
    const row = await sqlOne<{ org_unit_id: string | null }>("select org_unit_id from staff_members where id = $1", [input.assigneeId]);
    return row?.org_unit_id === access.orgUnitId;
  }
  return input.assigneeId === access.staffId || input.ownerName === access.staffName;
}

export function leadScopeClause(alias: string, startIndex: number, access: EffectiveAccess | null = currentAccess()) {
  if (!access || access.owner || access.adminPanel || access.dataScope === "all") {
    return { clause: "", params: [] as unknown[] };
  }
  if (access.dataScope === "team" && access.orgUnitId) {
    return {
      clause: ` and (${alias}.assignee_id in (select id from staff_members where org_unit_id = $${startIndex}) or ${alias}.assignee_id is null)`,
      params: [access.orgUnitId] as unknown[],
    };
  }
  return {
    clause: ` and (${alias}.assignee_id = $${startIndex} or ${alias}.owner_name = $${startIndex + 1})`,
    params: [access.staffId, access.staffName] as unknown[],
  };
}

async function backfillMissingGrants(roleId: string) {
  const grants = DEFAULT_GRANTS[roleId] ?? DEFAULT_GRANTS.viewer;
  for (const module of MODULES) {
    const existing = await sqlOne<{ n: number }>(
      "select count(*)::int as n from role_permissions where role_id = $1 and module = $2",
      [roleId, module.id],
    );
    if ((existing?.n ?? 0) > 0) continue;
    const allowed = new Set(grants[module.id] ?? []);
    for (const action of ACTIONS) {
      await sql(
        `insert into role_permissions (role_id, module, action, allowed) values ($1,$2,$3,$4)
         on conflict (role_id, module, action) do nothing`,
        [roleId, module.id, action.id, allowed.has(action.id)],
      );
    }
  }
}

async function writeDefaultGrants(roleId: string) {
  const grants = DEFAULT_GRANTS[roleId] ?? DEFAULT_GRANTS.viewer;
  for (const module of MODULES) {
    const allowed = new Set(grants[module.id] ?? []);
    for (const action of ACTIONS) {
      await sql(
        `insert into role_permissions (role_id, module, action, allowed) values ($1,$2,$3,$4)
         on conflict (role_id, module, action) do update set allowed = excluded.allowed`,
        [roleId, module.id, action.id, allowed.has(action.id)],
      );
    }
  }
}

export async function resetRoleGrants(roleId: string) {
  if (roleId === "admin") return;
  await writeDefaultGrants(roleId);
}

function scopeRank(scope: string): number {
  if (scope === "all") return 3;
  if (scope === "team") return 2;
  return 1;
}

function widerScope(a: DataScope, b: DataScope): DataScope {
  return scopeRank(a) >= scopeRank(b) ? a : b;
}

export async function permissionsForRoles(roleIds: string[]) {
  const permissions: Record<string, string[]> = {};
  for (const module of MODULES) permissions[module.id] = [];
  let dataScope: DataScope = "own";
  if (roleIds.includes("admin")) {
    for (const module of MODULES) permissions[module.id] = ACTIONS.map((item) => item.id);
    return { permissions, dataScope: "all" as DataScope };
  }
  if (!roleIds.length) return { permissions, dataScope };
  const rows = await sql<{ role_id: string; module: string; action: string; allowed: boolean; data_scope: string }>(
    `select p.role_id, p.module, p.action, p.allowed, r.data_scope
     from role_permissions p
     join access_roles r on r.id = p.role_id
     where p.role_id = any($1::text[])`,
    [roleIds],
  );
  for (const row of rows) {
    dataScope = widerScope(dataScope, (row.data_scope as DataScope) || "own");
    if (!row.allowed) continue;
    const list = permissions[row.module] ?? [];
    if (!list.includes(row.action)) list.push(row.action);
    permissions[row.module] = list;
  }
  return { permissions, dataScope };
}

export async function roleIdsForStaff(staffId: string, fallbackRole: string) {
  const rows = await sql<{ role_id: string }>("select role_id from staff_role_assignments where staff_id = $1", [staffId]);
  const ids = rows.map((row) => row.role_id);
  if (!ids.length && fallbackRole) return [fallbackRole];
  return ids;
}

export async function buildAccess(input: {
  staffId: string | null;
  staffName: string;
  orgUnitId: string | null;
  realRole: string;
  role: string;
  owner: boolean;
  preview: boolean;
  method?: string;
}): Promise<EffectiveAccess> {
  await ensureAdminSeed();
  const adminReal = input.owner || input.realRole === "admin";
  const roleIds = input.preview ? [input.role] : input.staffId ? await roleIdsForStaff(input.staffId, input.realRole) : [input.role];
  const effectiveRoles = adminReal && !input.preview ? ["admin"] : roleIds;
  const { permissions, dataScope } = await permissionsForRoles(effectiveRoles);
  const adminPanel = adminReal && !input.preview;
  return {
    staffId: input.staffId,
    staffName: input.staffName,
    orgUnitId: input.orgUnitId,
    realRole: input.owner ? "admin" : input.realRole,
    role: input.role,
    roleIds: effectiveRoles,
    owner: input.owner,
    adminPanel,
    dataScope: adminPanel ? "all" : dataScope,
    permissions,
    menus: menusFor(permissions, adminPanel),
    method: input.method ?? "GET",
  };
}

export function allows(module: string, action: ActionId = "view") {
  const access = currentAccess();
  if (!access) return false;
  if (access.owner || (access.adminPanel && access.realRole === "admin")) return true;
  return (access.permissions[module] ?? []).includes(action);
}

export function allowsArea(area: string, action?: ActionId) {
  const access = currentAccess();
  if (!access) return null;
  if (access.owner || access.adminPanel) return true;
  const needed = action ?? methodAction(access.method);
  const modules = AREA_MODULES[area] ?? [area as ModuleId];
  return modules.some((module) => (access.permissions[module] ?? []).includes(needed) || (needed !== "view" && (access.permissions[module] ?? []).includes("view") && needed === "edit" && (access.permissions[module] ?? []).includes("edit")));
}

export function denyUnless(module: string, action: ActionId, message: string) {
  if (allows(module, action)) return null;
  return message;
}

export async function publishedStages(service?: string | null): Promise<ProcessStage[]> {
  await ensureAdminSeed();
  let processId: string | null = null;
  if (service) {
    const catalog = await sqlOne<{ process_def_id: string | null }>(
      "select process_def_id from service_catalog where service = $1 and process_def_id is not null limit 1",
      [service],
    );
    processId = catalog?.process_def_id ?? null;
  }
  const def = processId
    ? await sqlOne<{ id: string; published_version: number | null }>("select id, published_version from process_defs where id = $1", [processId])
    : await sqlOne<{ id: string; published_version: number | null }>("select id, published_version from process_defs where is_default = true limit 1");
  if (!def?.published_version) return DEFAULT_STAGES;
  const version = await sqlOne<{ stages: ProcessStage[] | string }>(
    "select stages from process_versions where process_id = $1 and version = $2",
    [def.id, def.published_version],
  );
  const stages = parseJson<ProcessStage[]>(version?.stages, DEFAULT_STAGES);
  return stages.length ? stages : DEFAULT_STAGES;
}

export async function stageAllowed(stage: string, service?: string | null) {
  const stages = await publishedStages(service);
  return stages.some((item) => item.id === stage);
}

export async function publishedTransitions(service?: string | null) {
  await ensureAdminSeed();
  let processId: string | null = null;
  if (service) {
    const catalog = await sqlOne<{ process_def_id: string | null }>(
      "select process_def_id from service_catalog where service = $1 and process_def_id is not null limit 1",
      [service],
    );
    processId = catalog?.process_def_id ?? null;
  }
  const def = processId
    ? await sqlOne<{ id: string; published_version: number | null }>("select id, published_version from process_defs where id = $1", [processId])
    : await sqlOne<{ id: string; published_version: number | null }>("select id, published_version from process_defs where is_default = true limit 1");
  if (!def?.published_version) return DEFAULT_TRANSITIONS;
  const version = await sqlOne<{ transitions: { from: string; to: string }[] | string }>(
    "select transitions from process_versions where process_id = $1 and version = $2",
    [def.id, def.published_version],
  );
  return parseJson(version?.transitions, DEFAULT_TRANSITIONS);
}

export async function transitionAllowed(from: string, to: string, service?: string | null) {
  if (from === to) return true;
  if (!(await stageAllowed(to, service))) return false;
  const transitions = await publishedTransitions(service);
  if (!transitions.length) return true;
  return transitions.some((item) => item.from === from && item.to === to);
}

export function scopeSql(alias: string, access: EffectiveAccess | null) {
  if (!access || access.dataScope === "all" || access.adminPanel || access.owner) return { clause: "", params: [] as unknown[] };
  if (access.dataScope === "team" && access.orgUnitId) {
    return {
      clause: ` and (${alias}.assignee_id in (select id from staff_members where org_unit_id = $SCOPE) or ${alias}.assignee_id is null)`,
      params: [access.orgUnitId],
    };
  }
  return {
    clause: ` and (${alias}.assignee_id = $SCOPE or ${alias}.owner_name = $NAME)`,
    params: [access.staffId, access.staffName],
  };
}

export async function logRoleChange(actor: string, summary: string, before: unknown, after: unknown) {
  await writeAudit({ actor, action: "role", entity: "access_roles", summary, before, after });
}

export { MODULES, ACTIONS, DEFAULT_STAGES };
