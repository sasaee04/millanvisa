import { toJalaali } from "jalaali-js";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export function toFaDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function fromFaDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function formatJalali(input: string | Date | null | undefined, withTime = false): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  const j = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const base = `${toFaDigits(j.jy)}/${toFaDigits(String(j.jm).padStart(2, "0"))}/${toFaDigits(String(j.jd).padStart(2, "0"))}`;
  if (!withTime) return base;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${base} ${toFaDigits(hh)}:${toFaDigits(mm)}`;
}

export function formatJalaliLong(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  const j = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return `${toFaDigits(j.jd)} ${MONTHS[j.jm - 1]} ${toFaDigits(j.jy)}`;
}

export function todayJalali(): string {
  return formatJalali(new Date());
}

export function daysBetween(from: string | Date, to: string | Date = new Date()): number {
  const a = typeof from === "string" ? new Date(from) : from;
  const b = typeof to === "string" ? new Date(to) : to;
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
}

export function formatEuro(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${toFaDigits(value.toLocaleString("en-US"))} یورو`;
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  if (!phone) return null;
  const digits = fromFaDigits(phone).replace(/\D/g, "");
  if (!digits) return null;
  let intl = digits;
  if (intl.startsWith("00")) intl = intl.slice(2);
  if (intl.startsWith("0")) intl = `98${intl.slice(1)}`;
  if (intl.startsWith("9") && intl.length === 10) intl = `98${intl}`;
  const url = new URL(`https://wa.me/${intl}`);
  if (text) url.searchParams.set("text", text);
  return url.toString();
}

const WORDS: Record<string, string> = {
  open: "باز",
  returned: "برگشت برای اصلاح",
  done: "انجام‌شده",
  draft: "پیش‌نویس",
  sent: "ارسال‌شده",
  accepted: "پذیرفته‌شده",
  paid: "تسویه‌شده",
  partial: "پرداخت جزئی",
  overdue: "سررسید گذشته",
  scheduled: "زمان‌بندی‌شده",
  queued: "در صف انتشار",
  active: "فعال",
  ready: "آماده",
  demo_sent: "نمایشی",
  failed: "ناموفق",
  call: "تماس",
  phone: "تماس",
  whatsapp: "واتس‌اپ",
  sms: "پیامک",
  email: "ایمیل",
  note: "یادداشت",
  instagram: "اینستاگرام",
  telegram: "تلگرام",
  facebook: "فیسبوک",
  linkedin: "لینکدین",
  bale: "بله",
  eitaa: "ایتا",
  rubika: "روبیکا",
  aparat: "آپارات",
  google: "گوگل",
  lead_created: "سرنخ جدید",
  lead_silent: "سکوت سرنخ",
  missing_docs: "مدرک ناقص",
  invoice_overdue: "فاکتور معوق",
  stage_change: "تغییر مرحله",
  admin: "مدیر سیستم",
  sales_manager: "مدیر فروش",
  consultant: "مشاور",
  accountant: "حسابدار",
  marketing: "بازاریابی",
  score: "امتیاز",
  create: "ثبت",
  stage: "مرحله",
  update: "به‌روزرسانی",
  intake: "جذب",
  upload: "بارگذاری",
  docs: "مدارک",
  embassy: "سفارت",
  approved: "تأیید",
  transfer: "واریز",
  card: "کارت",
  reviewed: "بررسی‌شده",
  received: "دریافت‌شده",
  missing: "ناقص",
};

export function faWord(value: string | null | undefined): string {
  if (!value) return "—";
  return WORDS[value] ?? value;
}

export function localizeStageWords(text: string): string {
  const map: Record<string, string> = {
    new: "جدید",
    scored: "امتیازدهی",
    qualified: "واجد شرایط",
    consultation: "مشاوره",
    proposal: "پیشنهاد",
    contract: "قرارداد",
    documents: "مدارک",
    embassy: "سفارت",
    approved: "تأیید",
    lost: "از دست رفته",
  };
  return text.replace(/\b(new|scored|qualified|consultation|proposal|contract|documents|embassy|approved|lost)\b/g, (id) => map[id] ?? id);
}

export function formatJalaliMonth(ym: string): string {
  const [year, month] = ym.split("-").map(Number);
  if (!year || !month) return ym;
  const j = toJalaali(year, month, 15);
  return `${MONTHS[j.jm - 1]} ${toFaDigits(j.jy)}`;
}

export function normalizePhone(phone: string | null | undefined): string {
  if (!phone) return "";
  return fromFaDigits(phone).replace(/[^\d+]/g, "");
}
