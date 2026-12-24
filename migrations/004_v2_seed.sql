-- v2 sample operating data. All rows marked sample.

insert into staff_members (id, full_name, email, role, countries, commission_rate, is_sample) values
('aaaaaaaa-aaaa-4aaa-8aaa-000000000001','مدیر میلان ویزا','owner.sample@example.com','admin','spain,greece,france,switzerland,oman,dubai,uk',0.05,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000002','خانم کاظمی','kazemi.sample@example.com','sales_manager','spain,greece',0.07,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000003','کارشناس ۱','c1.sample@example.com','consultant','spain,france',0.08,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000004','کارشناس ۲','c2.sample@example.com','consultant','greece,oman',0.08,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000005','کارشناس ۳','c3.sample@example.com','consultant','uk,dubai,switzerland',0.08,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000006','حسابدار موسسه','acc.sample@example.com','accountant',null,0,true),
('aaaaaaaa-aaaa-4aaa-8aaa-000000000007','کارشناس بازاریابی','mkt.sample@example.com','marketing',null,0,true)
on conflict (id) do nothing;

insert into companies (id, name, city, phone, notes, is_sample) values
('bbbbbbbb-bbbb-4bbb-8bbb-000000000001','بازرگانی رضایی','تهران','02188000001','معرفی چند متقاضی تمکن مالی — نمونه',true),
('bbbbbbbb-bbbb-4bbb-8bbb-000000000002','کلینیک دندانپزشکی صادقی','تهران','02188000002','پرونده تأییدشده — نمونه',true),
('bbbbbbbb-bbbb-4bbb-8bbb-000000000003','رستوران قاسمی','تهران','02188000003','ثبت شرکت اسپانیا — نمونه',true)
on conflict (id) do nothing;

update leads set
  assignee_id = case owner_name
    when 'کارشناس ۱' then 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003'::uuid
    when 'کارشناس ۲' then 'aaaaaaaa-aaaa-4aaa-8aaa-000000000004'::uuid
    when 'کارشناس ۳' then 'aaaaaaaa-aaaa-4aaa-8aaa-000000000005'::uuid
    when 'مدیر فروش' then 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'::uuid
    else 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'::uuid
  end,
  last_touch_at = coalesce(first_response_at, created_at),
  sla_due_at = created_at + interval '4 hours',
  utm_source = case source
    when 'instagram' then 'instagram'
    when 'google' then 'google'
    when 'telegram' then 'telegram'
    when 'form' then 'website'
    else source
  end,
  utm_medium = case when source in ('instagram','telegram') then 'social' when source = 'google' then 'organic' else 'direct' end,
  utm_campaign = case
    when service = 'financial' and country = 'spain' then 'spain-financial-1405'
    when service = 'property' then 'golden-visa'
    when service = 'nomad' then 'spain-nomad'
    else 'brand'
  end,
  tags = case when heat = 'hot' then 'داغ,پیگیری فوری' when heat = 'warm' then 'گرم' else 'جدید' end
where is_sample = true;

insert into contacts (id, full_name, phone, email, company_id, city, notes, is_sample)
select
  ('cccccccc-cccc-4ccc-8ccc-' || substr(replace(id::text,'-',''), 21, 12))::uuid,
  full_name, phone, email,
  case full_name
    when 'علی رضایی' then 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001'::uuid
    when 'لیلا صادقی' then 'bbbbbbbb-bbbb-4bbb-8bbb-000000000002'::uuid
    when 'نیما قاسمی' then 'bbbbbbbb-bbbb-4bbb-8bbb-000000000003'::uuid
    else null
  end,
  city, 'مخاطب نمونه متصل به سرنخ', true
from leads
where is_sample = true
on conflict (id) do nothing;

update leads l set contact_id = c.id
from contacts c
where l.is_sample and c.full_name = l.full_name and l.contact_id is null;

insert into tasks (id, title, kind, status, priority, due_at, assignee_id, lead_id, notes, is_sample) values
('dddddddd-dddd-4ddd-8ddd-000000000001','تماس اول با سارا محمدی','call','open','high','2026-12-24 12:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','11111111-1111-4111-8111-000000000001','SLA پاسخ اول — نمونه',true),
('dddddddd-dddd-4ddd-8ddd-000000000002','ارسال پاسخ اول علی رضایی','whatsapp','open','high','2026-12-24 16:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','11111111-1111-4111-8111-000000000002','سرنخ داغ — نمونه',true),
('dddddddd-dddd-4ddd-8ddd-000000000003','دعوت مریم احمدی به مشاوره','call','open','normal','2026-12-25 09:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000004','11111111-1111-4111-8111-000000000003',null,true),
('dddddddd-dddd-4ddd-8ddd-000000000004','جلسه حضوری حسین کریمی','meeting','open','normal','2026-12-26 07:30+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000004','11111111-1111-4111-8111-000000000004','دفتر ونک — نمونه',true),
('dddddddd-dddd-4ddd-8ddd-000000000005','پیگیری پیشنهاد نازنین حسینی','followup','open','high','2026-12-22 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','11111111-1111-4111-8111-000000000005','عقب‌افتاده — نمونه',true),
('dddddddd-dddd-4ddd-8ddd-000000000006','یادآوری گردش حساب فاطمه نوری','docs','open','high','2026-12-23 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000005','11111111-1111-4111-8111-000000000007',null,true),
('dddddddd-dddd-4ddd-8ddd-000000000007','آمادگی وقت سفارت امیر جعفری','embassy','open','high','2026-12-29 08:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000004','11111111-1111-4111-8111-000000000008',null,true),
('dddddddd-dddd-4ddd-8ddd-000000000008','نظرسنجی لیلا صادقی','aftercare','done','normal','2026-12-12 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000003','11111111-1111-4111-8111-000000000009',null,true),
('dddddddd-dddd-4ddd-8ddd-000000000009','پیگیری الهام رضوانی پس از ۷ روز سکوت','followup','open','normal','2026-12-24 11:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000005','11111111-1111-4111-8111-000000000016',null,true),
('dddddddd-dddd-4ddd-8ddd-000000000010','دریافت قرارداد رضا موسوی','contract','open','high','2026-12-25 12:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000002','11111111-1111-4111-8111-000000000006',null,true)
on conflict (id) do nothing;

insert into activities (id, lead_id, case_id, actor, kind, summary, channel, direction, created_at) values
('eeeeeeee-eeee-4eee-8eee-000000000001','11111111-1111-4111-8111-000000000002',null,'کارشناس ۱','call','تماس اول انجام شد و درآمد اجاره تأیید شد','phone','out','2026-12-23 10:00+00'),
('eeeeeeee-eeee-4eee-8eee-000000000002','11111111-1111-4111-8111-000000000002',null,'کارشناس ۱','whatsapp','پیش‌نویس پاسخ واتس‌اپ آماده شد و هنوز ارسال نشده','whatsapp','out','2026-12-23 10:20+00'),
('eeeeeeee-eeee-4eee-8eee-000000000003','11111111-1111-4111-8111-000000000003',null,'کارشناس ۲','note','متقاضی بین نومد و تمکن مردد است','note','internal','2026-12-21 15:00+00'),
('eeeeeeee-eeee-4eee-8eee-000000000004','11111111-1111-4111-8111-000000000005',null,'کارشناس ۱','email','پیشنهاد همکاری ایمیل شد','email','out','2026-12-17 12:30+00'),
('eeeeeeee-eeee-4eee-8eee-000000000005','11111111-1111-4111-8111-000000000007','22222222-2222-4222-8222-000000000002','کارشناس ۳','sms','یادآوری مدرک ناقص در صف قرار گرفت','sms','out','2026-12-20 09:10+00'),
('eeeeeeee-eeee-4eee-8eee-000000000006','11111111-1111-4111-8111-000000000016',null,'کارشناس ۳','whatsapp','پیام پیگیری بدون پاسخ ماند','whatsapp','out','2026-12-18 16:00+00')
on conflict (id) do nothing;

insert into saved_filters (id, name, scope, query, is_sample) values
('ffffffff-ffff-4fff-8fff-000000000001','سرنخ‌های داغ اسپانیا','leads','{"country":"spain","heat":"hot"}',true),
('ffffffff-ffff-4fff-8fff-000000000002','بدون پاسخ بیش از ۳ روز','leads','{"staleDays":3}',true),
('ffffffff-ffff-4fff-8fff-000000000003','فاکتورهای سررسید گذشته','invoices','{"overdue":true}',true)
on conflict (id) do nothing;

insert into price_items (id, service, country, title, amount_eur, notes, is_sample) values
('12121212-1212-4121-8121-000000000001','tourist','spain','ویزای توریستی اسپانیا',800,'برآورد نمونه؛ هزینه سایت اعلام نشده',true),
('12121212-1212-4121-8121-000000000002','tourist','uk','ویزای توریستی انگلیس',900,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000003','financial','spain','تمکن مالی اسپانیا',4500,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000004','financial','greece','تمکن مالی یونان',4200,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000005','financial','france','تمکن مالی فرانسه',4800,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000006','financial','switzerland','تمکن مالی سوئیس',7000,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000007','nomad','spain','دیجیتال نومد اسپانیا',3800,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000008','property','greece','گلدن ویزای یونان',6500,'برآورد نمونه؛ جدا از مبلغ ملک',true),
('12121212-1212-4121-8121-000000000009','property','spain','اقامت خرید ملک اسپانیا',6200,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000010','company','dubai','ثبت شرکت دبی',2800,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000011','company','oman','ثبت شرکت عمان',2400,'برآورد نمونه',true),
('12121212-1212-4121-8121-000000000012','company','spain','ثبت شرکت اسپانیا',3600,'برآورد نمونه',true)
on conflict (id) do nothing;

insert into quotes (id, code, lead_id, title, status, total_eur, notes, is_sample) values
('13131313-1313-4131-8131-000000000001','QT-001','11111111-1111-4111-8111-000000000005','پیشنهاد تمکن مالی فرانسه','sent',4800,'مبلغ نمونه — نمونه',true),
('13131313-1313-4131-8131-000000000002','QT-002','11111111-1111-4111-8111-000000000006','پیشنهاد ثبت شرکت دبی','accepted',2800,'نمونه',true),
('13131313-1313-4131-8131-000000000003','QT-003','11111111-1111-4111-8111-000000000007','پیشنهاد توریستی اسپانیا','accepted',800,'نمونه',true),
('13131313-1313-4131-8131-000000000004','QT-004','11111111-1111-4111-8111-000000000016','پیشنهاد توریستی اسپانیا','sent',800,'۷ روز بدون پاسخ — نمونه',true)
on conflict (id) do nothing;

insert into quote_lines (id, quote_id, title, amount_eur) values
('14141414-1414-4141-8141-000000000001','13131313-1313-4131-8131-000000000001','آماده‌سازی پرونده تمکن فرانسه',4800),
('14141414-1414-4141-8141-000000000002','13131313-1313-4131-8131-000000000002','ثبت شرکت و پشتیبانی اقامت دبی',2800),
('14141414-1414-4141-8141-000000000003','13131313-1313-4131-8131-000000000003','پرونده توریستی و وقت سفارت',800),
('14141414-1414-4141-8141-000000000004','13131313-1313-4131-8131-000000000004','پرونده توریستی اسپانیا',800)
on conflict (id) do nothing;

insert into contracts (id, code, quote_id, lead_id, case_id, title, status, accept_token, accepted_at, signer_name, body, is_sample) values
('15151515-1515-4151-8151-000000000001','CT-001','13131313-1313-4131-8131-000000000002','11111111-1111-4111-8111-000000000006','22222222-2222-4222-8222-000000000001','قرارداد ثبت شرکت دبی','sent','sample-contract-reza',null,null,'خدمات مورد توافق ثبت شرکت دبی. صدور اقامت تضمین نمی‌شود. مبلغ نمونه. — نمونه',true),
('15151515-1515-4151-8151-000000000002','CT-002','13131313-1313-4131-8131-000000000003','11111111-1111-4111-8111-000000000007','22222222-2222-4222-8222-000000000002','قرارداد توریستی اسپانیا','accepted','sample-contract-fatemeh','2026-12-14 10:00+00','فاطمه نوری','قرارداد نمونه پذیرفته شده. تصمیم نهایی با سفارت است.',true),
('15151515-1515-4151-8151-000000000003','CT-003',null,'11111111-1111-4111-8111-000000000009','22222222-2222-4222-8222-000000000004','قرارداد تمکن اسپانیا','accepted','sample-contract-leila','2026-10-20 10:00+00','لیلا صادقی','قرارداد نمونه پرونده تأییدشده.',true)
on conflict (id) do nothing;

insert into invoices (id, code, lead_id, contract_id, title, status, total_eur, paid_eur, due_at, assignee_id, is_sample) values
('16161616-1616-4161-8161-000000000001','INV-001','11111111-1111-4111-8111-000000000007','15151515-1515-4151-8151-000000000002','فاکتور توریستی فاطمه نوری','partial',800,400,'2026-12-20 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000005',true),
('16161616-1616-4161-8161-000000000002','INV-002','11111111-1111-4111-8111-000000000009','15151515-1515-4151-8151-000000000003','فاکتور تمکن لیلا صادقی','paid',4500,4500,'2026-11-01 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000003',true),
('16161616-1616-4161-8161-000000000003','INV-003','11111111-1111-4111-8111-000000000006','15151515-1515-4151-8151-000000000001','پیش‌فاکتور ثبت شرکت رضا موسوی','open',2800,0,'2026-12-22 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000002',true),
('16161616-1616-4161-8161-000000000004','INV-004','11111111-1111-4111-8111-000000000008',null,'فاکتور گلدن ویزای امیر جعفری','partial',6500,3000,'2026-12-28 10:00+00','aaaaaaaa-aaaa-4aaa-8aaa-000000000004',true)
on conflict (id) do nothing;

insert into invoice_lines (id, invoice_id, title, amount_eur) values
('17171717-1717-4171-8171-000000000001','16161616-1616-4161-8161-000000000001','خدمات پرونده توریستی',800),
('17171717-1717-4171-8171-000000000002','16161616-1616-4161-8161-000000000002','خدمات تمکن مالی اسپانیا',4500),
('17171717-1717-4171-8171-000000000003','16161616-1616-4161-8161-000000000003','ثبت شرکت دبی',2800),
('17171717-1717-4171-8171-000000000004','16161616-1616-4161-8161-000000000004','گلدن ویزای یونان',6500)
on conflict (id) do nothing;

insert into installments (id, invoice_id, title, amount_eur, due_at, status) values
('18181818-1818-4181-8181-000000000001','16161616-1616-4161-8161-000000000001','قسط اول',400,'2026-12-14 10:00+00','paid'),
('18181818-1818-4181-8181-000000000002','16161616-1616-4161-8161-000000000001','قسط دوم',400,'2026-12-20 10:00+00','overdue'),
('18181818-1818-4181-8181-000000000003','16161616-1616-4161-8161-000000000003','پرداخت کامل',2800,'2026-12-22 10:00+00','overdue'),
('18181818-1818-4181-8181-000000000004','16161616-1616-4161-8161-000000000004','قسط اول',3000,'2026-12-01 10:00+00','paid'),
('18181818-1818-4181-8181-000000000005','16161616-1616-4161-8161-000000000004','قسط دوم',3500,'2026-12-28 10:00+00','open')
on conflict (id) do nothing;

insert into payments (id, invoice_id, amount_eur, method, paid_at, note, is_sample) values
('19191919-1919-4191-8191-000000000001','16161616-1616-4161-8161-000000000001',400,'transfer','2026-12-14 11:00+00','قسط اول — نمونه',true),
('19191919-1919-4191-8191-000000000002','16161616-1616-4161-8161-000000000002',4500,'transfer','2026-10-22 11:00+00','تسویه — نمونه',true),
('19191919-1919-4191-8191-000000000003','16161616-1616-4161-8161-000000000004',3000,'card','2026-12-01 12:00+00','قسط اول — نمونه',true)
on conflict (id) do nothing;

insert into automation_rules (id, name, enabled, trigger_type, conditions, actions, is_sample) values
('20202020-2020-4202-8202-000000000001','سرنخ جدید: امتیاز، تخصیص و پیش‌نویس خوشامد',true,'lead_created','{}','[{"type":"score"},{"type":"assign_round_robin"},{"type":"draft_welcome"}]',true),
('20202020-2020-4202-8202-000000000002','سکوت ۵ روزه: پیگیری',true,'lead_silent','{"days":5}','[{"type":"create_followup"},{"type":"draft_followup"}]',true),
('20202020-2020-4202-8202-000000000003','مدرک ناقص: یادآوری',true,'missing_docs','{}','[{"type":"draft_doc_reminder"}]',true),
('20202020-2020-4202-8202-000000000004','فاکتور سررسید گذشته: یادآوری',true,'invoice_overdue','{}','[{"type":"draft_invoice_reminder"}]',true),
('20202020-2020-4202-8202-000000000005','تغییر مرحله: اعلان داخلی',true,'stage_change','{}','[{"type":"notify"}]',true)
on conflict (id) do nothing;

insert into automation_logs (id, rule_id, status, summary, created_at) values
('21212121-2121-4212-8212-000000000001','20202020-2020-4202-8202-000000000001','ok','سرنخ نمونه شیوا اکبری تخصیص و پیش‌نویس خوشامد گرفت','2026-12-23 20:05+00'),
('21212121-2121-4212-8212-000000000002','20202020-2020-4202-8202-000000000004','ok','یادآوری فاکتور INV-003 در صف تأیید قرار گرفت','2026-12-23 08:00+00')
on conflict (id) do nothing;

insert into outbox (id, channel, recipient, body, status, lead_id, needs_confirm, is_sample) values
('23232323-2323-4232-8232-000000000001','whatsapp','09121110002','سلام آقای رضایی، وقت بخیر. برای تمکن مالی اسپانیا مشاوره رایگان حضوری در دفتر ونک داریم. صدور ویزا تضمین نمی‌شود. — پیش‌نویس نمونه','draft','11111111-1111-4111-8111-000000000002',true,true),
('23232323-2323-4232-8232-000000000002','sms','09121110007','خانم نوری، گردش حساب پرونده توریستی هنوز ناقص است. لطفاً با کارشناس پرونده هماهنگ کنید. — پیش‌نویس نمونه','draft','11111111-1111-4111-8111-000000000007',true,true)
on conflict (id) do nothing;

insert into campaigns (id, name, channel, utm_campaign, status, budget_note, spend_eur, is_sample) values
('24242424-2424-4242-8242-000000000001','تمکن مالی اسپانیا اینستاگرام','instagram','spain-financial-1405','active','بودجه نمونه',1200,true),
('24242424-2424-4242-8242-000000000002','گلدن ویزای یونان','google','golden-visa','active','بودجه نمونه',1800,true),
('24242424-2424-4242-8242-000000000003','دیجیتال نومد تلگرام','telegram','spain-nomad','scheduled','بودجه نمونه',400,true),
('24242424-2424-4242-8242-000000000004','خبرنامه سایت','email','brand','draft','—',0,true)
on conflict (id) do nothing;

insert into content_posts (id, campaign_id, channel, title, body, scheduled_at, status, is_sample) values
('25252525-2525-4252-8252-000000000001','24242424-2424-4242-8242-000000000001','instagram','تمکن مالی بدون سرمایه‌گذاری','اقامت تمکن مالی اسپانیا به گفته سایت بدون خرید ملک است. شرایط نهایی را کارشناس تأیید می‌کند.','2026-12-25 15:00+00','scheduled',true),
('25252525-2525-4252-8252-000000000002','24242424-2424-4242-8242-000000000002','telegram','گلدن ویزای یونان','حداقل سرمایه اعلام‌شده سایت ۲۵۰ هزار یورو است. مشاوره رایگان در دفتر ونک.','2026-12-26 10:00+00','draft',true),
('25252525-2525-4252-8252-000000000003','24242424-2424-4242-8242-000000000003','bale','خروجی بله برای نومد','نسخه آماده انتشار در بله — نمونه','2026-12-27 09:00+00','draft',true),
('25252525-2525-4252-8252-000000000004',null,'linkedin','ثبت شرکت برای مدیران','پیش‌نویس لینکدین برای ثبت شرکت — نمونه',null,'draft',true)
on conflict (id) do nothing;

insert into portal_links (id, token, lead_id, case_id, contract_id, is_sample) values
('26262626-2626-4262-8262-000000000001','sample-portal-fatemeh','11111111-1111-4111-8111-000000000007','22222222-2222-4222-8222-000000000002','15151515-1515-4151-8151-000000000002',true),
('26262626-2626-4262-8262-000000000002','sample-portal-reza','11111111-1111-4111-8111-000000000006','22222222-2222-4222-8222-000000000001','15151515-1515-4151-8151-000000000001',true)
on conflict (id) do nothing;

insert into intake_log (id, channel, payload, lead_id, status, created_at) values
('27272727-2727-4272-8272-000000000001','form','{"name":"سارا محمدی","utm_source":"website"}','11111111-1111-4111-8111-000000000001','accepted','2026-12-24 06:10+00'),
('27272727-2727-4272-8272-000000000002','telegram','{"text":"نمونه پیام ربات"}',null,'demo','2026-12-23 18:00+00')
on conflict (id) do nothing;
