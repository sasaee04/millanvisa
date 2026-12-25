-- Spain paths the owner can edit. No prices are inserted.
-- Golden visa is not added; it was abolished in 2025.

insert into service_catalog (id, process_key, service, country, name, description, form_schema, bpmn_process_key, active, is_sample)
values
(
  '33333333-3333-4333-8333-000000000011',
  'MilanVisa_student_spain',
  'student',
  'spain',
  'ویزای تحصیلی اسپانیا',
  'مسیر تحصیل در اسپانیا. شرایط پذیرش و مدارک را کارشناس بررسی می‌کند. صدور ویزا تضمین نمی‌شود.',
  '{"fields":[{"key":"education_history","label":"سابقه تحصیل","type":"textarea","required":true},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}',
  'MilanVisaStudentSpain',
  true,
  false
),
(
  '33333333-3333-4333-8333-000000000012',
  'MilanVisa_work_spain',
  'work',
  'spain',
  'ویزای کاری اسپانیا',
  'مسیر کار در اسپانیا. پیشنهاد شغلی و مدارک را کارشناس بررسی می‌کند. صدور ویزا تضمین نمی‌شود.',
  '{"fields":[{"key":"occupation","label":"شغل","type":"text","required":true},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}',
  'MilanVisaWorkSpain',
  true,
  false
),
(
  '33333333-3333-4333-8333-000000000013',
  'MilanVisa_family_spain',
  'family',
  'spain',
  'الحاق خانواده اسپانیا',
  'مسیر همراهی خانواده در اسپانیا. نسبت و مدارک را کارشناس بررسی می‌کند. صدور ویزا تضمین نمی‌شود.',
  '{"fields":[{"key":"family_notes","label":"نسبت و همراهان","type":"text","required":true},{"key":"notes","label":"توضیح کوتاه","type":"textarea","required":false}]}',
  'MilanVisaFamilySpain',
  true,
  false
)
on conflict (process_key) do nothing;
