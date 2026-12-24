alter table app_settings add column if not exists last_backup_at timestamptz;
alter table app_settings add column if not exists eur_irr_rate integer not null default 700000;
alter table app_settings add column if not exists vapid_public text;
alter table app_settings add column if not exists vapid_private text;

alter table payments add column if not exists gateway text;
alter table payments add column if not exists gateway_ref text;
alter table payments add column if not exists installment_id uuid;

create table if not exists consultant_slots (
  id uuid primary key,
  staff_id uuid references staff_members(id) on delete cascade,
  weekday integer,
  slot_date date,
  start_hm text not null,
  end_hm text not null,
  duration_min integer not null default 45,
  active boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists appointments (
  id uuid primary key,
  lead_id uuid references leads(id) on delete set null,
  staff_id uuid references staff_members(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'booked',
  channel text not null default 'office',
  client_name text,
  client_phone text,
  client_email text,
  notes text,
  reminder_drafted boolean not null default false,
  no_show boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists payment_intents (
  id uuid primary key,
  token text unique not null,
  invoice_id uuid not null references invoices(id) on delete cascade,
  installment_id uuid references installments(id) on delete set null,
  gateway text not null,
  amount_eur integer not null,
  amount_irr integer not null,
  authority text,
  status text not null default 'pending',
  verified_at timestamptz,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists inbox_messages (
  id uuid primary key,
  channel text not null,
  direction text not null,
  peer text,
  lead_id uuid references leads(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  body text not null,
  status text not null default 'received',
  template_name text,
  external_id text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists kb_articles (
  id uuid primary key,
  country text not null,
  visa_type text not null,
  title text not null,
  requirements text,
  documents text,
  timeline text,
  fees text,
  faqs jsonb not null default '[]'::jsonb,
  source_url text,
  sourced boolean not null default false,
  review_note text,
  is_sample boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id uuid primary key,
  actor text not null,
  action text not null,
  entity text not null,
  entity_id text,
  summary text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create table if not exists backups (
  id uuid primary key,
  kind text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  id uuid primary key,
  staff_email text,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists appointments_starts_idx on appointments (starts_at);
create index if not exists inbox_lead_idx on inbox_messages (lead_id, created_at);
create index if not exists inbox_peer_idx on inbox_messages (peer);
create index if not exists kb_country_idx on kb_articles (country, visa_type);
create index if not exists audit_created_idx on audit_log (created_at desc);
create index if not exists payment_intents_token_idx on payment_intents (token);
