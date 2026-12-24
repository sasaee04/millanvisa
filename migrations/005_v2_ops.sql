alter table app_settings add column if not exists last_automation_at timestamptz;

insert into opt_outs (id, phone, reason) values
('28282828-2828-4282-8282-000000000001', '09120000000', 'انصراف نمونه از پیامک تبلیغاتی')
on conflict (phone) do nothing;

insert into checklist_items (id, case_id, person_label, item_label, status, source_note) values
('33333333-3333-4333-8333-000000000009','22222222-2222-4222-8222-000000000001','متقاضی اصلی','پاسپورت','missing','نمونه صفحه متقاضی'),
('33333333-3333-4333-8333-000000000010','22222222-2222-4222-8222-000000000001','متقاضی اصلی','مدارک ثبت شرکت دبی','missing','نمونه صفحه متقاضی'),
('33333333-3333-4333-8333-000000000011','22222222-2222-4222-8222-000000000001','همسر','پاسپورت','missing','نمونه صفحه متقاضی')
on conflict (id) do nothing;
