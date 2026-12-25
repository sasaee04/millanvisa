-- 019_unsloth_site.sql
-- جداول صفحه‌های تازه پس از پورت طراحی Unsloth. بدون داده نمونه و بدون نام ساختگی.

create table if not exists site_posts (
  id uuid primary key,
  slug text unique not null,
  title text not null,
  body text not null,
  status text not null default 'draft',
  author_name text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists site_testimonials (
  id uuid primary key,
  display_name text not null,
  body text not null,
  rating integer,
  status text not null default 'draft',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists contact_messages (
  id uuid primary key,
  full_name text not null,
  phone text,
  subject text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists feedback_responses (
  id uuid primary key,
  session_quality integer,
  nps_score integer,
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists support_tickets (
  id uuid primary key,
  subject text not null,
  body text not null,
  status text not null default 'open',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ticket_messages (
  id uuid primary key,
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  author_name text,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists referrals (
  id uuid primary key,
  referrer_name text not null,
  referred_name text not null,
  referred_phone text,
  note text,
  status text not null default 'new',
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists currency_rates (
  currency text primary key,
  rate_irr numeric not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

create table if not exists assessments (
  id uuid primary key,
  goal text,
  country text,
  language_level text,
  funds_note text,
  score integer,
  summary text,
  created_at timestamptz not null default now()
);

create table if not exists forum_threads (
  id uuid primary key,
  title text not null,
  body text not null,
  author_name text,
  created_at timestamptz not null default now()
);

create table if not exists forum_posts (
  id uuid primary key,
  thread_id uuid not null references forum_threads(id) on delete cascade,
  body text not null,
  author_name text,
  created_at timestamptz not null default now()
);

create table if not exists resume_drafts (
  id uuid primary key,
  staff_email text,
  full_name text,
  education text,
  work_history text,
  languages text,
  updated_at timestamptz not null default now()
);

create table if not exists travel_plans (
  id uuid primary key,
  title text not null,
  destination text,
  notes text,
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists notification_reads (
  staff_email text not null,
  item_key text not null,
  read_at timestamptz not null default now(),
  primary key (staff_email, item_key)
);
