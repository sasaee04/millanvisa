alter table leads add column if not exists contact_id uuid;
alter table leads add column if not exists company_id uuid;
alter table leads add column if not exists assignee_id uuid;
alter table leads add column if not exists utm_source text;
alter table leads add column if not exists utm_medium text;
alter table leads add column if not exists utm_campaign text;
alter table leads add column if not exists utm_content text;
alter table leads add column if not exists last_touch_at timestamptz;
alter table leads add column if not exists sla_due_at timestamptz;
alter table leads add column if not exists tags text;

alter table app_settings add column if not exists preview_role text;
alter table app_settings add column if not exists sla_hours integer not null default 4;

alter table activities add column if not exists channel text;
alter table activities add column if not exists direction text;

create table if not exists staff_members (
  id uuid primary key,
  full_name text not null,
  email text,
  role text not null,
  countries text,
  active boolean not null default true,
  commission_rate numeric not null default 0.08,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists companies (
  id uuid primary key,
  name text not null,
  city text,
  phone text,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key,
  full_name text not null,
  phone text,
  email text,
  company_id uuid references companies(id),
  city text,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key,
  title text not null,
  kind text not null default 'followup',
  status text not null default 'open',
  priority text not null default 'normal',
  due_at timestamptz,
  assignee_id uuid references staff_members(id),
  lead_id uuid references leads(id) on delete cascade,
  case_id uuid references cases(id) on delete set null,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists saved_filters (
  id uuid primary key,
  name text not null,
  scope text not null default 'leads',
  query jsonb not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists price_items (
  id uuid primary key,
  service text not null,
  country text not null,
  title text not null,
  amount_eur integer not null,
  notes text,
  is_sample boolean not null default false
);

create table if not exists quotes (
  id uuid primary key,
  code text unique not null,
  lead_id uuid references leads(id),
  title text not null,
  status text not null default 'draft',
  total_eur integer not null default 0,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists quote_lines (
  id uuid primary key,
  quote_id uuid not null references quotes(id) on delete cascade,
  title text not null,
  amount_eur integer not null
);

create table if not exists contracts (
  id uuid primary key,
  code text unique not null,
  quote_id uuid references quotes(id),
  lead_id uuid references leads(id),
  case_id uuid references cases(id),
  title text not null,
  status text not null default 'sent',
  accept_token text unique not null,
  accepted_at timestamptz,
  signer_name text,
  body text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key,
  code text unique not null,
  lead_id uuid references leads(id),
  contract_id uuid references contracts(id),
  title text not null,
  status text not null default 'open',
  total_eur integer not null default 0,
  paid_eur integer not null default 0,
  due_at timestamptz,
  assignee_id uuid references staff_members(id),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists invoice_lines (
  id uuid primary key,
  invoice_id uuid not null references invoices(id) on delete cascade,
  title text not null,
  amount_eur integer not null
);

create table if not exists installments (
  id uuid primary key,
  invoice_id uuid not null references invoices(id) on delete cascade,
  title text not null,
  amount_eur integer not null,
  due_at timestamptz,
  status text not null default 'open'
);

create table if not exists payments (
  id uuid primary key,
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount_eur integer not null,
  method text not null default 'transfer',
  paid_at timestamptz not null default now(),
  note text,
  is_sample boolean not null default false
);

create table if not exists automation_rules (
  id uuid primary key,
  name text not null,
  enabled boolean not null default true,
  trigger_type text not null,
  conditions jsonb not null default '{}'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists automation_logs (
  id uuid primary key,
  rule_id uuid references automation_rules(id) on delete set null,
  status text not null,
  summary text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists outbox (
  id uuid primary key,
  channel text not null,
  recipient text,
  body text not null,
  status text not null default 'draft',
  lead_id uuid references leads(id) on delete set null,
  needs_confirm boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key,
  name text not null,
  channel text not null,
  utm_campaign text,
  status text not null default 'draft',
  budget_note text,
  spend_eur integer not null default 0,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists content_posts (
  id uuid primary key,
  campaign_id uuid references campaigns(id) on delete set null,
  channel text not null,
  title text not null,
  body text not null,
  scheduled_at timestamptz,
  status text not null default 'draft',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists portal_links (
  id uuid primary key,
  token text unique not null,
  lead_id uuid references leads(id) on delete cascade,
  case_id uuid references cases(id) on delete set null,
  contract_id uuid references contracts(id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists intake_log (
  id uuid primary key,
  channel text not null,
  payload jsonb,
  lead_id uuid references leads(id) on delete set null,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists opt_outs (
  id uuid primary key,
  phone text not null unique,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists assistant_threads (
  id uuid primary key,
  title text,
  created_at timestamptz not null default now()
);

create index if not exists tasks_due_idx on tasks (due_at);
create index if not exists tasks_status_idx on tasks (status);
create index if not exists invoices_status_idx on invoices (status);
create index if not exists leads_assignee_idx on leads (assignee_id);
