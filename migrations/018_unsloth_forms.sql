-- 018_unsloth_forms.sql
-- فرم‌های استخراج‌شده از گفتگوی Unsloth Studio (thread __LOCALID_7EtMwox).
-- منبع: طراحی‌های HTML صفحه‌های میلان ویزا؛ فقط صفحه‌هایی که فیلد ورودی یا مدرک داشتند به فرم تبدیل شدند.
-- Idempotent: اگر form_key از قبل باشد دست نمی‌خورد (do nothing). attach_apply=false تا فرم پذیرش عمومی تغییر نکند.
-- پیش‌نیاز: migrations/016_admin_panel.sql (جدول‌های form_defs و form_versions).

-- ثبت درخواست جدید ویزا
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('3ddf10a6-2505-5f4f-9245-e351885e6ef8', 'unsloth-visa-application', 'ثبت درخواست جدید ویزا', 1, $fs${"title": "ثبت درخواست جدید ویزا", "fields": [{"key": "first_name_en", "label": "نام (به انگلیسی)", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "last_name_en", "label": "نام خانوادگی (به انگلیسی)", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "passport_number", "label": "شماره پاسپورت", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "passport_expiry", "label": "تاریخ انقضای پاسپورت", "type": "date", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '3e622b07-91b6-5088-ba92-507b715ea87a', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-visa-application'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- ورود به حساب کاربری
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('e8f08a15-cf80-5423-ba29-d1e2a0405a33', 'unsloth-login', 'ورود به حساب کاربری', 1, $fs${"title": "ورود به حساب کاربری", "fields": [{"key": "email_or_mobile", "label": "ایمیل یا شماره موبایل", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "password", "label": "کلمه عبور", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '7b9b6e61-f2ee-5104-ac88-d6b0c4995ca7', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-login'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- ارسال پیام مستقیم به مدیریت
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('f6211535-d1a9-5109-ad99-bf708c500e62', 'unsloth-contact', 'ارسال پیام مستقیم به مدیریت', 1, $fs${"title": "ارسال پیام مستقیم به مدیریت", "fields": [{"key": "full_name", "label": "نام و نام خانوادگی", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "phone", "label": "شماره تماس", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "subject", "label": "موضوع پیام", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "message", "label": "متن پیام", "type": "textarea", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '9901094d-526c-5eb2-bc28-30d3206a32a0', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-contact'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- رزرو وقت مشاوره تخصصی
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('cce4f1f3-a279-59c0-aeab-42b0d8d2a939', 'unsloth-booking', 'رزرو وقت مشاوره تخصصی', 1, $fs${"title": "رزرو وقت مشاوره تخصصی", "fields": [{"key": "session_type", "label": "۱. انتخاب نوع جلسه مشاوره", "type": "select", "required": false, "validation": {}, "options": ["مشاوره ویدیویی آنلاین", "مشاوره حضوری در دفتر"], "showIf": null}, {"key": "appointment_day", "label": "۲. انتخاب روز و ساعت آزاد", "type": "date", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "appointment_slot", "label": "ساعت‌های قابل رزرو برای ۷ دی:", "type": "select", "required": false, "validation": {}, "options": ["۱۰:۰۰ - ۱۰:۴۵ صبح", "۱۱:۳۰ - ۱۲:۱۵ صبح", "۱۶:۰۰ - ۱۶:۴۵ عصر", "۱۸:۰۰ - ۱۸:۴۵ عصر"], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '3a94effa-c7d5-5ffe-96ea-25f2492295af', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-booking'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- چک‌لیست قدم‌به‌قدم ویزا
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('1f6ae139-40d0-5e67-be1d-3fd17fb32f2e', 'unsloth-visa-checklist', 'چک‌لیست قدم‌به‌قدم ویزا', 1, $fs${"title": "چک‌لیست قدم‌به‌قدم ویزا", "fields": [{"key": "task_translation", "label": "ترجمه رسمی مدارک تحصیلی و ریزنمرات", "type": "boolean", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "task_police_clearance", "label": "دریافت گواهی عدم سوءپیشینه", "type": "boolean", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "task_biometrics", "label": "گرفتن وقت انگشت‌نگاری (بیومتریک)", "type": "boolean", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "task_medical", "label": "انجام معاینات پزشکی (Medical Exam)", "type": "boolean", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select 'a792635b-7471-5e88-9e8c-b551fbb94b7f', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-visa-checklist'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- محاسبه‌گر هزینه‌ها و نرخ ارز سفارت
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('652aee33-c035-51f0-b1ff-b0f215202431', 'unsloth-currency-calculator', 'محاسبه‌گر هزینه‌ها و نرخ ارز سفارت', 1, $fs${"title": "محاسبه‌گر هزینه‌ها و نرخ ارز سفارت", "fields": [{"key": "amount_foreign", "label": "مبلغ به ارز خارجی", "type": "number", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "currency", "label": "انتخاب ارز مقصد", "type": "select", "required": false, "validation": {}, "options": ["دلار کانادا (CAD)", "دلار آمریکا (USD)", "یورو (EUR)", "دلار استرالیا (AUD)"], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '5d527f27-baee-56de-9d12-681419c95bc4', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-currency-calculator'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- نظرسنجی و ارزیابی رضایت مشتری
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('3c1bc4dd-8e91-56c9-8b97-8604e4abd89f', 'unsloth-feedback', 'نظرسنجی و ارزیابی رضایت مشتری', 1, $fs${"title": "نظرسنجی و ارزیابی رضایت مشتری", "fields": [{"key": "session_quality", "label": "کیفیت جلسه مشاوره چطور بود؟", "type": "select", "required": false, "validation": {}, "options": ["۱", "۲", "۳", "۴", "۵"], "showIf": null}, {"key": "nps_score", "label": "چقدر احتمال دارد Millanvisa را به دوستان خود پیشنهاد کنید؟ (از ۱ تا ۱۰)", "type": "select", "required": false, "validation": {}, "options": ["۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "۱۰"], "showIf": null}, {"key": "comment", "label": "نظر یا پیشنهاد اصلاحی شما (اختیاری)", "type": "textarea", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select 'c1e9b8ce-5ece-5464-9b78-11e359c38fb0', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-feedback'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- مرکز ترجمه و بومی‌سازی هوشمند
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('9b537804-8d07-569b-a8cf-4876dc2b89e2', 'unsloth-document-translation', 'مرکز ترجمه و بومی‌سازی هوشمند', 1, $fs${"title": "مرکز ترجمه و بومی‌سازی هوشمند", "fields": [{"key": "target_language", "label": "انتخاب زبان مقصد", "type": "select", "required": false, "validation": {}, "options": ["انگلیسی (رسمی سفارت کانادا و آمریکا)", "آلمانی (استاندارد سفارت آلمان)", "فرانسوی (کبک و فرانسه)", "اسپانیایی"], "showIf": null}, {"key": "document_type", "label": "نوع سند", "type": "select", "required": false, "validation": {}, "options": ["ریز نمرات و مدرک دانشگاهی", "گواهی اشتغال به کار و سابقه بیمه", "سند ملک یا تمکن مالی", "شناسنامه و مدارک هویتی"], "showIf": null}], "documents": ["فایل مدرک"]}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '11219a3f-719b-5ae4-abaa-2e5c212c6fde', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-document-translation'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- بارگذاری و مدیریت مدارک
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('ca6d8e10-1799-5772-ac2e-310313e9bcd6', 'unsloth-documents-upload', 'بارگذاری و مدیریت مدارک', 1, $fs${"title": "بارگذاری و مدیریت مدارک", "fields": [], "documents": ["گگذرنامه (پاسپورت معتبر)", "ترجمه مدرک تحصیلی و ریزنمرات", "نامه تمکن مالی بانکی"]}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select 'dce824df-1def-5f00-b4dc-add05b29f48a', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-documents-upload'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- تولید ریلز و ویدیوی هوش مصنوعی (AI Video Studio)
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('8d05af19-fedb-52d9-8636-c386b585b3d3', 'unsloth-instagram-reels', 'تولید ریلز و ویدیوی هوش مصنوعی (AI Video Studio)', 1, $fs${"title": "تولید ریلز و ویدیوی هوش مصنوعی (AI Video Studio)", "fields": [{"key": "video_topic", "label": "موضوع ویدیو / ریلز", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "voice_tone", "label": "لحن گوینده", "type": "select", "required": false, "validation": {}, "options": ["رسمی و تخصصی", "صمیمی و پرانرژی", "جدی و حقوقی"], "showIf": null}, {"key": "output_format", "label": "فرمت خروجی", "type": "select", "required": false, "validation": {}, "options": ["ریلز اینستاگرام (9:16)", "پست ویدیویی (1:1)"], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select 'e42bb760-d891-5b4d-af3b-06800ac29c1b', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-instagram-reels'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- تنظیمات حساب کاربری
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('00f4463f-1308-528e-a07e-56b72c86d769', 'unsloth-account-settings', 'تنظیمات حساب کاربری', 1, $fs${"title": "تنظیمات حساب کاربری", "fields": [{"key": "full_name", "label": "نام کامل", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "email", "label": "ایمیل", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "mobile", "label": "شماره موبایل", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "current_password", "label": "رمز عبور فعلی", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "new_password", "label": "رمز عبور جدید", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "confirm_new_password", "label": "تکرار رمز عبور جدید", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}], "documents": ["تصویر پروفایل"]}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '4d670b91-89b3-53f0-bbcc-c6c961f324aa', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-account-settings'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- چقدر شانس دریافت ویزا دارید؟
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('075d3b98-ea29-564b-8d96-4a6594cbfcaa', 'unsloth-visa-assessment', 'چقدر شانس دریافت ویزا دارید؟', 1, $fs${"title": "چقدر شانس دریافت ویزا دارید؟", "fields": [{"key": "migration_goal", "label": "هدف اصلی شما از مهاجرت چیست؟", "type": "select", "required": false, "validation": {}, "options": ["ویزای تحصیلی", "ویزای کاری", "سرمایه‌گذاری / ثبت شرکت", "ویزای توریستی"], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select 'e970e702-7439-5a71-acc7-7aa68944e19b', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-visa-assessment'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);

-- تولیدکننده متن کمپین و تبلیغات با هوش مصنوعی (AI Ad Copywriter)
insert into form_defs (id, form_key, title, version, schema_json, attach_service, attach_stage, attach_apply, is_sample, updated_by)
values ('93fc5f00-f883-58f4-89ca-11fcd2dc456b', 'unsloth-ad-copywriter', 'تولیدکننده متن کمپین و تبلیغات با هوش مصنوعی (AI Ad Copywriter)', 1, $fs${"title": "تولیدکننده متن کمپین و تبلیغات با هوش مصنوعی (AI Ad Copywriter)", "fields": [{"key": "campaign_goal", "label": "هدف کمپین", "type": "text", "required": false, "validation": {}, "options": [], "showIf": null}, {"key": "target_platform", "label": "پلتفرم هدف", "type": "select", "required": false, "validation": {}, "options": ["Google Ads (Search Intent)", "Instagram Ads (Reels & Story)", "Meta Retargeting"], "showIf": null}], "documents": []}$fs$::jsonb, null, null, false, false, 'unsloth-import')
on conflict (form_key) do nothing;
insert into form_versions (id, form_id, version, schema_json, created_by)
select '008e44ba-9ef0-51f7-b502-f1971e5a22c3', d.id, 1, d.schema_json, 'unsloth-import' from form_defs d
where d.form_key = 'unsloth-ad-copywriter'
  and not exists (select 1 from form_versions v where v.form_id = d.id and v.version = 1);
