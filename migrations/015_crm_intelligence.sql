alter table leads add column if not exists lifecycle_stage text not null default 'lead';
alter table leads add column if not exists proposal_sent_at timestamptz;
alter table leads add column if not exists stall_reason text;
alter table leads add column if not exists next_followup_at timestamptz;
alter table leads add column if not exists win_probability integer;
alter table leads add column if not exists converted_at timestamptz;

alter table contacts add column if not exists lifecycle_stage text not null default 'lead';
alter table contacts add column if not exists converted_at timestamptz;

alter table app_settings add column if not exists operaton_base_url text;

create table if not exists agent_actions (
  id uuid primary key,
  lead_id uuid references leads(id) on delete set null,
  case_id uuid references cases(id) on delete set null,
  action_type text not null,
  channel text not null default 'system',
  title text not null,
  draft_message text not null default '',
  rationale text,
  due_jalali text,
  status text not null default 'pending_approval',
  source text not null default 'assistant',
  payload jsonb,
  created_by text,
  decided_by text,
  decided_at timestamptz,
  execution_note text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists agent_actions_status_idx on agent_actions (status, created_at desc);

create table if not exists service_catalog (
  id uuid primary key,
  process_key text unique not null,
  service text not null,
  country text not null,
  name text not null,
  description text,
  form_schema jsonb not null,
  bpmn_process_key text not null,
  active boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists service_requests (
  id uuid primary key,
  tracking_code text unique not null,
  lead_id uuid references leads(id) on delete set null,
  catalog_id uuid references service_catalog(id) on delete set null,
  process_key text not null,
  process_name text not null,
  status text not null default 'submitted',
  stage_label text not null default 'ثبت شده',
  form_data jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists service_requests_lead_idx on service_requests (lead_id);

update leads
set proposal_sent_at = coalesce(
      proposal_sent_at,
      case when is_sample then stage_entered_at - interval '18 days' else stage_entered_at end
    ),
    stall_reason = coalesce(stall_reason, 'پیشنهاد ارسال شده و هنوز تصمیم مشتری ثبت نشده'),
    next_followup_at = coalesce(next_followup_at, due_at),
    win_probability = coalesce(win_probability, case stage
      when 'new' then 10 when 'scored' then 20 when 'qualified' then 30 when 'consultation' then 40
      when 'proposal' then 50 when 'contract' then 75 when 'documents' then 85 when 'embassy' then 90
      when 'approved' then 100 when 'lost' then 0 else 25 end),
    lifecycle_stage = case
      when stage in ('contract', 'documents', 'embassy', 'approved') then 'customer'
      when stage in ('qualified', 'consultation', 'proposal') then 'applicant'
      else lifecycle_stage
    end
where stage in ('proposal', 'contract');

update leads
set win_probability = coalesce(win_probability, case stage
  when 'new' then 10 when 'scored' then 20 when 'qualified' then 30 when 'consultation' then 40
  when 'proposal' then 50 when 'contract' then 75 when 'documents' then 85 when 'embassy' then 90
  when 'approved' then 100 when 'lost' then 0 else 25 end)
where win_probability is null;

update leads
set lifecycle_stage = 'customer',
    converted_at = coalesce(converted_at, updated_at)
where stage in ('documents', 'embassy', 'approved');

insert into service_catalog (id, process_key, service, country, name, description, form_schema, bpmn_process_key, active, is_sample)
values
('33333333-3333-4333-8333-000000000001', 'MilanVisa_financial_spain', 'financial', 'spain', 'تمکن مالی اسپانیا', 'پذیرش اولیه تمکن مالی اسپانیا — نمونه', '{"fields":[{"key":"income_note","label":"منبع درآمد","type":"text","required":true},{"key":"family_notes","label":"همراهان","type":"text","required":false},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaFinancialSpain', true, true),
('33333333-3333-4333-8333-000000000002', 'MilanVisa_property_greece', 'property', 'greece', 'اقامت خرید ملک یونان', 'پذیرش اولیه گلدن ویزای یونان — نمونه', '{"fields":[{"key":"budget_note","label":"بودجه تقریبی ملک","type":"text","required":true},{"key":"family_notes","label":"همراهان","type":"text","required":false},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaPropertyGreece', true, true),
('33333333-3333-4333-8333-000000000003', 'MilanVisa_nomad_spain', 'nomad', 'spain', 'دیجیتال نومد اسپانیا', 'پذیرش اولیه نومد اسپانیا — نمونه', '{"fields":[{"key":"occupation","label":"شغل","type":"text","required":true},{"key":"income_note","label":"درآمد دورکاری","type":"text","required":false},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaNomadSpain', true, true),
('33333333-3333-4333-8333-000000000004', 'MilanVisa_company_dubai', 'company', 'dubai', 'ثبت شرکت دبی', 'پذیرش اولیه ثبت شرکت دبی — نمونه', '{"fields":[{"key":"occupation","label":"نوع فعالیت","type":"text","required":true},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaCompanyDubai', true, true),
('33333333-3333-4333-8333-000000000005', 'MilanVisa_tourist_spain', 'tourist', 'spain', 'ویزای توریستی اسپانیا', 'پذیرش اولیه توریستی اسپانیا — نمونه', '{"fields":[{"key":"travel_history","label":"سابقه سفر","type":"text","required":false},{"key":"passport_status","label":"وضعیت پاسپورت","type":"text","required":true},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaTouristSpain', true, true),
('33333333-3333-4333-8333-000000000006', 'MilanVisa_financial_france', 'financial', 'france', 'تمکن مالی فرانسه', 'پذیرش اولیه تمکن مالی فرانسه — نمونه', '{"fields":[{"key":"income_note","label":"منبع درآمد","type":"text","required":true},{"key":"family_notes","label":"همراهان","type":"text","required":false},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}', 'MilanVisaFinancialFrance', true, true)
on conflict (process_key) do nothing;

insert into service_requests (id, tracking_code, lead_id, catalog_id, process_key, process_name, status, stage_label, form_data, is_sample)
values
('44444444-4444-4444-8444-000000000001', 'REQ-1405-0001', '11111111-1111-4111-8111-000000000005', '33333333-3333-4333-8333-000000000006', 'MilanVisa_financial_france', 'تمکن مالی فرانسه', 'in_progress', 'پیشنهاد', '{"income_note":"درآمد پایدار"}', true)
on conflict (tracking_code) do nothing;

insert into agent_actions (id, lead_id, action_type, channel, title, draft_message, rationale, due_jalali, status, source, created_by, is_sample)
values
('55555555-5555-4555-8555-000000000001', '11111111-1111-4111-8111-000000000005', 'send_whatsapp', 'whatsapp', 'پیگیری پیشنهاد نازنین', 'سلام نازنین، اگر درباره پیشنهاد تمکن مالی فرانسه سؤالی دارید کارشناس میلان ویزا آماده توضیح است. صدور ویزا تضمین نمی‌شود.', 'پیشنهاد بیش از ۷ روز بدون پاسخ مانده — نمونه', '۱۴۰۵/۱۰/۰۴', 'pending_approval', 'automation', 'اتوماسیون', true),
('55555555-5555-4555-8555-000000000002', '11111111-1111-4111-8111-000000000016', 'create_followup', 'system', 'پیگیری الهام رضوانی', 'تماس پیگیری پیشنهاد توریستی اسپانیا', 'پیشنهاد ارسال شده و پیگیری عقب افتاده — نمونه', '۱۴۰۵/۱۰/۰۴', 'pending_approval', 'assistant', 'دستیار', true),
('55555555-5555-4555-8555-000000000003', '11111111-1111-4111-8111-000000000006', 'escalate_manager', 'system', 'ارجاع قرارداد رضا موسوی', 'قرارداد ثبت شرکت دبی هنوز امضا نشده است.', 'مرحله قرارداد نیاز به تصمیم مدیر فروش دارد — نمونه', '۱۴۰۵/۱۰/۰۵', 'pending_approval', 'assistant', 'دستیار', true)
on conflict (id) do nothing;
