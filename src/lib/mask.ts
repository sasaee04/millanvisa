const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+|00)?(?:98|0)?9\d{9}|\b0\d{10}\b/g;
const PASSPORT = /\b[A-Z]{1,2}\d{6,9}\b/gi;
const NATIONAL_ID = /\b\d{10}\b/g;
const ADDRESS = /(?:خیابان|کوچه|بلوار|میدان|پلاک|واحد)\s+[^\n،,]{2,40}/g;

export function maskSensitive(input: string) {
  return input
    .replace(EMAIL, "[ایمیل پوشانده]")
    .replace(PHONE, "[تلفن پوشانده]")
    .replace(PASSPORT, "[مدرک پوشانده]")
    .replace(NATIONAL_ID, "[شناسه پوشانده]")
    .replace(ADDRESS, "[نشانی پوشانده]");
}

export function maskValue(value: unknown): unknown {
  if (typeof value === "string") return maskSensitive(value);
  if (Array.isArray(value)) return value.map(maskValue);
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (/phone|mobile|email|passport|address|national|notes|recipient/i.test(key)) next[key] = item ? "[پوشانده]" : item;
      else next[key] = maskValue(item);
    }
    return next;
  }
  return value;
}
