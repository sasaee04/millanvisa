-- Admin panel: roles, org, processes, forms, cartable, ID cards, legal dues, system settings.
-- Additive only. Sample rows are labelled is_sample.

alter table staff_members add column if not exists org_unit_id uuid;
alter table staff_members add column if not exists last_login_at timestamptz;
alter table staff_members add column if not exists last_activity_at timestamptz;
alter table staff_members add column if not exists phone text;
alter table staff_members add column if not exists invited_at timestamptz;

alter table app_settings add column if not exists company_name text;
alter table app_settings add column if not exists company_logo text;
alter table app_settings add column if not exists work_hours jsonb;
alter table app_settings add column if not exists holidays jsonb;
alter table app_settings add column if not exists numbering jsonb;
alter table app_settings add column if not exists notify_templates jsonb;
alter table app_settings add column if not exists report_widgets jsonb;

alter table service_catalog add column if not exists process_def_id uuid;
alter table service_catalog add column if not exists form_id uuid;

create table if not exists org_units (
  id uuid primary key,
  name text not null,
  kind text not null default 'team',
  parent_id uuid references org_units(id) on delete set null,
  manager_staff_id uuid references staff_members(id) on delete set null,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists access_roles (
  id text primary key,
  label text not null,
  description text,
  builtin boolean not null default false,
  locked boolean not null default false,
  data_scope text not null default 'own',
  is_sample boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists role_permissions (
  role_id text not null references access_roles(id) on delete cascade,
  module text not null,
  action text not null,
  allowed boolean not null default false,
  primary key (role_id, module, action)
);

create table if not exists staff_role_assignments (
  staff_id uuid not null references staff_members(id) on delete cascade,
  role_id text not null references access_roles(id) on delete cascade,
  primary key (staff_id, role_id)
);

create table if not exists process_defs (
  id uuid primary key,
  process_key text unique not null,
  name text not null,
  description text,
  is_default boolean not null default false,
  published_version integer,
  draft_version integer not null default 1,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists process_versions (
  id uuid primary key,
  process_id uuid not null references process_defs(id) on delete cascade,
  version integer not null,
  status text not null default 'draft',
  stages jsonb not null default '[]',
  transitions jsonb not null default '[]',
  bpmn_xml text not null default '',
  note text,
  created_by text,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (process_id, version)
);

create table if not exists form_defs (
  id uuid primary key,
  form_key text unique not null,
  title text not null,
  version integer not null default 1,
  schema_json jsonb not null default '{}',
  attach_service text,
  attach_stage text,
  attach_apply boolean not null default false,
  is_sample boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists form_versions (
  id uuid primary key,
  form_id uuid not null references form_defs(id) on delete cascade,
  version integer not null,
  schema_json jsonb not null,
  created_by text,
  created_at timestamptz not null default now(),
  unique (form_id, version)
);

create table if not exists cartable_tasks (
  id uuid primary key,
  title text not null,
  process_id uuid references process_defs(id) on delete set null,
  process_key text,
  stage_id text,
  lead_id uuid references leads(id) on delete set null,
  case_id uuid references cases(id) on delete set null,
  assignee_id uuid references staff_members(id) on delete set null,
  role_id text,
  status text not null default 'open',
  due_at timestamptz,
  comment text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cartable_tasks_assignee_idx on cartable_tasks (assignee_id, status);
create index if not exists cartable_tasks_role_idx on cartable_tasks (role_id, status);

create table if not exists cartable_events (
  id uuid primary key,
  task_id uuid not null references cartable_tasks(id) on delete cascade,
  actor text not null,
  action text not null,
  note text,
  from_assignee uuid,
  to_assignee uuid,
  created_at timestamptz not null default now()
);

create table if not exists service_cards (
  id uuid primary key,
  process_id uuid references process_defs(id) on delete set null,
  catalog_id uuid references service_catalog(id) on delete set null,
  title text not null,
  goal text,
  sipoc jsonb not null default '{}',
  steps jsonb not null default '[]',
  roles jsonb not null default '[]',
  documents jsonb not null default '[]',
  kpis jsonb not null default '[]',
  risks jsonb not null default '[]',
  tariff text,
  sla text,
  status text not null default 'draft',
  version integer not null default 1,
  is_sample boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists document_archive (
  id uuid primary key,
  card_id uuid references service_cards(id) on delete set null,
  title text not null,
  kind text not null default 'card',
  body text,
  is_sample boolean not null default false,
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists legal_dues (
  id uuid primary key,
  lead_id uuid references leads(id) on delete set null,
  case_id uuid references cases(id) on delete set null,
  kind text not null,
  title text not null,
  due_at timestamptz not null,
  status text not null default 'open',
  reminder_queued boolean not null default false,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists legal_dues_due_idx on legal_dues (due_at, status);
