create table if not exists app_settings (
  id integer primary key default 1,
  gemini_model text not null default 'gemini-flash-lite-latest',
  updated_at timestamptz not null default now()
);

insert into app_settings (id, gemini_model)
values (1, 'gemini-flash-lite-latest')
on conflict (id) do nothing;

create table if not exists leads (
  id uuid primary key,
  code text unique not null,
  full_name text not null,
  phone text,
  email text,
  source text not null default 'form',
  service text,
  country text,
  stage text not null default 'new',
  score integer,
  heat text,
  age integer,
  marital_status text,
  family_notes text,
  occupation text,
  income_note text,
  budget_note text,
  travel_history text,
  passport_status text,
  city text,
  notes text,
  owner_name text,
  next_action text,
  due_at timestamptz,
  estimated_value_eur integer,
  ai_consent boolean not null default false,
  is_sample boolean not null default false,
  lost_reason text,
  first_response_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stage_entered_at timestamptz not null default now()
);

create table if not exists cases (
  id uuid primary key,
  code text unique not null,
  lead_id uuid references leads(id),
  title text not null,
  service text,
  country text,
  stage text not null default 'documents',
  status_note text,
  embassy_at timestamptz,
  docs_complete boolean not null default false,
  docs_deficient boolean not null default false,
  outcome text not null default 'pending',
  owner_name text,
  last_action_at timestamptz,
  due_at timestamptz,
  contract_signed_at timestamptz,
  docs_completed_at timestamptz,
  satisfaction_score integer,
  companions text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key,
  case_id uuid references cases(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  kind text not null default 'other',
  filename text not null,
  mime text not null,
  bytes bytea not null,
  size_bytes integer not null,
  review_status text,
  review_text text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists checklist_items (
  id uuid primary key,
  case_id uuid not null references cases(id) on delete cascade,
  person_label text not null,
  item_label text not null,
  status text not null default 'missing',
  source_note text
);

create table if not exists activities (
  id uuid primary key,
  lead_id uuid references leads(id) on delete cascade,
  case_id uuid references cases(id) on delete cascade,
  actor text,
  kind text not null,
  summary text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists ai_outputs (
  id uuid primary key,
  lead_id uuid references leads(id) on delete cascade,
  case_id uuid references cases(id) on delete cascade,
  skill text not null,
  model text,
  output_text text not null,
  created_at timestamptz not null default now()
);

create table if not exists marketing_plans (
  id uuid primary key,
  title text not null,
  channels text,
  services text,
  output_text text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists stage_history (
  id uuid primary key,
  lead_id uuid not null references leads(id) on delete cascade,
  from_stage text,
  to_stage text not null,
  changed_at timestamptz not null default now()
);

create index if not exists leads_stage_idx on leads (stage);
create index if not exists leads_source_idx on leads (source);
create index if not exists cases_lead_idx on cases (lead_id);
create index if not exists documents_case_idx on documents (case_id);
create index if not exists activities_lead_idx on activities (lead_id);
create index if not exists stage_history_lead_idx on stage_history (lead_id);
