-- App login behind the platform gate. Passwords are stored as scrypt hashes with a per-account salt.
-- Sessions are server-side. No sample passwords are seeded.
-- Statements stay idempotent so a retry after a partial apply can finish.

do $$ begin
  create table app_accounts (
    id uuid primary key,
    kind text not null,
    staff_id uuid references staff_members(id) on delete cascade,
    lead_id uuid references leads(id) on delete set null,
    full_name text not null,
    email text,
    phone text,
    password_salt text,
    password_hash text,
    active boolean not null default true,
    failed_logins integer not null default 0,
    locked_until timestamptz,
    onboarding_done boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
exception
  when duplicate_table then null;
  when duplicate_object then null;
end $$;

create unique index if not exists app_accounts_email_uidx on app_accounts (lower(email)) where email is not null and email <> '';
create unique index if not exists app_accounts_phone_uidx on app_accounts (phone) where phone is not null and phone <> '';
create unique index if not exists app_accounts_staff_uidx on app_accounts (staff_id) where staff_id is not null;

do $$ begin
  create table app_sessions (
    id uuid primary key,
    account_id uuid not null references app_accounts(id) on delete cascade,
    token_hash text not null unique,
    expires_at timestamptz not null,
    revoked_at timestamptz,
    created_at timestamptz not null default now()
  );
exception
  when duplicate_table then null;
  when duplicate_object then null;
end $$;

create index if not exists app_sessions_account_idx on app_sessions (account_id);

alter table support_tickets add column if not exists lead_id uuid references leads(id) on delete set null;
alter table support_tickets add column if not exists account_id uuid;
