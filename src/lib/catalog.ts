export const STAGES = [
  { id: "new", label: "جدید", hint: "ثبت اولیه" },
  { id: "scored", label: "امتیازدهی", hint: "داغ / گرم / سرد" },
  { id: "qualified", label: "واجد شرایط", hint: "پیش‌ارزیابی" },
  { id: "consultation", label: "مشاوره", hint: "جلسه رایگان" },
  { id: "proposal", label: "پیشنهاد", hint: "پیشنهاد همکاری" },
  { id: "contract", label: "قرارداد", hint: "امضا و پرداخت" },
  { id: "documents", label: "مدارک", hint: "جمع‌آوری و بررسی" },
  { id: "embassy", label: "سفارت", hint: "وقت و پیگیری" },
  { id: "approved", label: "تأیید", hint: "ویزا یا اقامت" },
  { id: "lost", label: "از دست رفته", hint: "انصراف یا رد" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

export const SOURCES = [
  { id: "form", label: "فرم سایت" },
  { id: "phone", label: "تماس تلفنی" },
  { id: "whatsapp", label: "واتس‌اپ" },
  { id: "email", label: "ایمیل" },
  { id: "instagram", label: "اینستاگرام" },
  { id: "telegram", label: "تلگرام" },
  { id: "google", label: "گوگل / سئو" },
  { id: "divar", label: "دیوار" },
  { id: "referral", label: "معرفی" },
] as const;

export const SERVICES = [
  { id: "property", label: "اقامت با خرید ملک", countries: ["spain", "greece"] },
  { id: "financial", label: "اقامت تمکن مالی", countries: ["spain", "greece", "france", "switzerland"] },
  { id: "nomad", label: "دیجیتال نومد", countries: ["spain"] },
  { id: "company", label: "ثبت شرکت", countries: ["oman", "dubai", "spain", "uk", "france"] },
  { id: "tourist", label: "ویزای توریستی", countries: ["spain", "uk"] },
] as const;

export const COUNTRIES = [
  { id: "spain", label: "اسپانیا" },
  { id: "greece", label: "یونان" },
  { id: "france", label: "فرانسه" },
  { id: "switzerland", label: "سوئیس" },
  { id: "oman", label: "عمان" },
  { id: "dubai", label: "دبی" },
  { id: "uk", label: "انگلیس" },
] as const;

export const HEATS = [
  { id: "hot", label: "داغ" },
  { id: "warm", label: "گرم" },
  { id: "cold", label: "سرد" },
  { id: "unknown", label: "نامشخص" },
] as const;

export const MODELS = [
  { id: "gemini-flash-lite-latest", label: "gemini-flash-lite-latest (پیش‌فرض)" },
  { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite" },
  { id: "gemini-3.1-flash-lite", label: "gemini-3.1-flash-lite" },
] as const;

export const SKILLS = [
  { id: "lead-finding", code: "milanvisa-lead-finding", label: "پیدا کردن سرنخ", short: "سرنخ‌یابی" },
  { id: "lead-scoring", code: "milanvisa-lead-scoring", label: "امتیازدهی سرنخ", short: "امتیاز" },
  { id: "eligibility-assessment", code: "milanvisa-eligibility-assessment", label: "پیش‌ارزیابی شرایط", short: "ارزیابی" },
  { id: "consultation-booking", code: "milanvisa-consultation-booking", label: "رزرو مشاوره", short: "مشاوره" },
  { id: "proposal-writer", code: "milanvisa-proposal-writer", label: "پیشنهاد و قرارداد", short: "پیشنهاد" },
  { id: "objection-handling", code: "milanvisa-objection-handling", label: "پاسخ به اعتراض", short: "اعتراض" },
  { id: "document-checklist", code: "milanvisa-document-checklist", label: "چک‌لیست مدارک", short: "چک‌لیست" },
  { id: "document-review", code: "milanvisa-document-review", label: "بررسی مدارک", short: "بررسی مدرک" },
  { id: "followup-messages", code: "milanvisa-followup-messages", label: "پیام پیگیری", short: "پیگیری" },
  { id: "marketing-content-calendar", code: "milanvisa-marketing-content-calendar", label: "تقویم محتوا", short: "محتوا" },
  { id: "case-status-report", code: "milanvisa-case-status-report", label: "گزارش وضعیت پرونده", short: "وضعیت" },
] as const;

export type SkillId = (typeof SKILLS)[number]["id"];

export const LEAD_SKILLS: SkillId[] = [
  "lead-scoring",
  "eligibility-assessment",
  "consultation-booking",
  "objection-handling",
  "proposal-writer",
  "document-checklist",
  "followup-messages",
];

export const CASE_SKILLS: SkillId[] = [
  "document-checklist",
  "document-review",
  "followup-messages",
  "proposal-writer",
  "case-status-report",
  "objection-handling",
];

export const OWNERS = ["کارشناس ۱", "کارشناس ۲", "کارشناس ۳", "مدیر فروش"];

export const DOC_KINDS = [
  { id: "passport", label: "پاسپورت" },
  { id: "photo", label: "عکس" },
  { id: "bank", label: "گردش حساب" },
  { id: "insurance", label: "بیمه" },
  { id: "ticket", label: "بلیط / واچر" },
  { id: "job", label: "مدارک شغلی" },
  { id: "income", label: "مدارک درآمد" },
  { id: "other", label: "سایر" },
];

export function labelOf<T extends { id: string; label: string }>(list: readonly T[], id: string | null | undefined) {
  return list.find((item) => item.id === id)?.label ?? id ?? "—";
}

export function countriesForService(serviceId: string | null | undefined) {
  const service = SERVICES.find((item) => item.id === serviceId);
  if (!service) return COUNTRIES;
  return COUNTRIES.filter((country) => (service.countries as readonly string[]).includes(country.id));
}

export const KNOWLEDGE_BASE = `
پایگاه دانش میلان ویزا (فقط از صفحات عمومی milan-visa.com؛ هر مورد نامعلوم با «—»):
- نام: موسسه حقوقی بین‌المللی میلان ویزا / شرکت مهاجرتی میلان ویزا
- آمار اعلام‌شده: ۸۰۰+ ویزای موفق، ۷+ سال سابقه شرکت، ۴۰+ نیروی انسانی
- ارزش‌ها: شفافیت، پشتیبانی در تمام مراحل، مشاوره رایگان با جلسات حضوری
- تلفن / واتس‌اپ: ۰۲۱-۷۲۴۷۹۵۵۵ / ۰۹۱۲۶۷۷۹۰۹۴
- ایمیل: info@milan-visa.com
- آدرس: تهران، میدان ونک، خیابان ملاصدرا، نرسیده به پل کردستان، کوچه صدر، پلاک ۱۲
- هزینه خدمات موسسه در سایت منتشر نشده: —
- شبکه‌های اجتماعی مستقیم در صفحات بررسی‌شده: —

خدمات:
- اقامت با خرید ملک: اسپانیا، یونان
- اقامت تمکن مالی (خودحمایتی): اسپانیا، یونان، فرانسه، سوئیس
- دیجیتال نومد: اسپانیا
- ثبت شرکت: عمان، دبی، اسپانیا، انگلیس، فرانسه
- ویزای توریستی: اسپانیا (شنگن)، انگلیس

شرایط به گفته سایت (ممکن است با قوانین روز سفارت فرق کند):
- گلدن ویزا خرید ملک یونان: حداقل ۲۵۰ هزار یورو؛ اقامت دائم برای خانواده؛ فرزندان زیر ۲۱ سال (و بالای ۲۱ با شرایط خاص)؛ بدون نیاز به حضور دائم
- خرید ملک / سرمایه‌گذاری اسپانیا: خرید ملک با حداقل ارزش ۱۰۰ هزار یورو برای اقامت دائم؛ گلدن ویزا با ۵۰۰ هزار یورو پس از ۳ سال؛ خرید ملک از حدود ۶۰ هزار یورو (قیمت ملک، نه شرط اقامت)
- تمکن مالی اسپانیا: بدون سرمایه‌گذاری؛ اثبات درآمد غیرفعال ماهانه ۲ تا ۳ هزار یورو؛ همراهی همسر و فرزندان زیر ۱۸ سال؛ پس از ۵ سال اقامت دائم و پس از ۱۰ سال پاسپورت
- تمکن مالی یونان: اثبات توان مالی؛ بیمه درمانی؛ اجاره یا خرید مسکن الزامی؛ کارت سه‌ساله، تمدید دوساله، اقامت دائم سال پنجم
- تمکن مالی فرانسه (ویزای بازدیدکننده): منابع مالی پایدار؛ بیمه درمانی؛ محل سکونت؛ مصاحبه احتمالی؛ کارت یک‌ساله با تمدید سالانه
- تمکن مالی سوئیس: قرارداد با اداره مالیات کانتون؛ شرایط متفاوت در ۲۶ کانتون؛ عدم اشتغال؛ ترجمه رسمی مدارک
- دیجیتال نومد اسپانیا: مدرک تحصیلی مرتبط یا ۳ سال سابقه کاری مرتبط در حوزه دیجیتال؛ درآمد ۲ تا ۳ هزار یورو؛ کارت سه‌ساله. درآمد فریلنسری/دورکاری می‌تواند مرتبط باشد؛ درآمد غیرفعال شرط تمکن مالی است نه نومد.
- ثبت شرکت اسپانیا: سرمایه‌گذاری ۳ تا ۶۰ هزار یورو بسته به نوع شرکت
- ثبت شرکت دبی، عمان، انگلیس، فرانسه: اقامت برای مؤسس و همسر و فرزندان زیر ۱۸ سال؛ دبی همراه Emirates ID؛ عمان کارت معمولاً یک‌ساله
- ویزای توریستی اسپانیا: پاسپورت با حداقل ۶ ماه اعتبار، فرم، عکس، بیمه شنگن، بلیط رفت‌وبرگشت، واچر یا دعوت‌نامه، گردش حساب ۳ تا ۶ ماه، مدارک شغلی؛ خدمات موسسه شامل رزرو وقت سفارت و راهنمایی روز مصاحبه
- ویزای توریستی انگلیس: بررسی تخصصی پرونده و تکمیل فرم‌ها؛ اجازه کار یا اقامت دائم نمی‌دهد

قواعد ثابت:
- هیچ خروجی نباید صدور ویزا یا اقامت را تضمین کند؛ تصمیم نهایی با سفارت است.
- همیشه بنویس: «شرایط نهایی باید توسط کارشناس میلان ویزا و منبع رسمی سفارت تأیید شود.»
- خروجی هوش مصنوعی پیش‌نویس است و خط «بازبینی کارشناس: لازم» دارد.
- مبلغ خدمات را نساز؛ اگر مبلغ اعلام نشده بنویس «[توسط مدیر تعیین شود]».
- در متن خطاب به متقاضی از «—» استفاده نکن.
- ایموجی پرچم کشورها نگذار.
- اگر فقط نام و شماره هست، سرنخ را سرد نکن؛ بنویس «نامشخص — نیازمند تماس اول».
`.trim();
