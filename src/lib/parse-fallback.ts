import { fromFaDigits, normalizePhone } from "./format";

export function fallbackParse(text: string): {
  full_name: string | null;
  phone: string | null;
  email: string | null;
  source: string | null;
  service: string | null;
  country: string | null;
  notes: string;
} {
  const raw = fromFaDigits(text);
  const phoneMatch = raw.match(/(?:\+98|0098|0)?9\d{9}|0\d{10}|021[-\s]?\d{8}/);
  const emailMatch = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const nameMatch =
    text.match(/(?:نام(?: و نام خانوادگی)?|اسم)\s*[:：]\s*([^\n\r]+)/) ||
    text.match(/(?:من|اسمم)\s+([آ-ی]{2,24})/) ||
    text.match(/^([آ-یA-Za-z][آ-یA-Za-z\s]{2,40})$/m);
  let source: string | null = null;
  if (/واتس|whatsapp/i.test(text)) source = "whatsapp";
  else if (/اینستا|instagram|دایرکت/i.test(text)) source = "instagram";
  else if (/تلگرام|telegram/i.test(text)) source = "telegram";
  else if (/ایمیل|email/i.test(text)) source = "email";
  else if (/فرم|سایت/i.test(text)) source = "form";
  else if (/تماس|تلفن/i.test(text)) source = "phone";

  let service: string | null = null;
  if (/دیجیتال نومد|نومد/.test(text)) service = "nomad";
  else if (/تمکن/.test(text)) service = "financial";
  else if (/خرید ملک|گلدن/.test(text)) service = "property";
  else if (/ثبت شرکت/.test(text)) service = "company";
  else if (/توریست|شنگن/.test(text)) service = "tourist";

  let country: string | null = null;
  if (/اسپانیا/.test(text)) country = "spain";
  else if (/یونان/.test(text)) country = "greece";
  else if (/فرانسه/.test(text)) country = "france";
  else if (/سوئیس/.test(text)) country = "switzerland";
  else if (/عمان/.test(text)) country = "oman";
  else if (/دبی|امارات/.test(text)) country = "dubai";
  else if (/انگلیس|انگلستان/.test(text)) country = "uk";

  return {
    full_name: nameMatch?.[1]?.trim() || null,
    phone: phoneMatch ? normalizePhone(phoneMatch[0]) : null,
    email: emailMatch?.[0] ?? null,
    source,
    service,
    country,
    notes: text.trim().slice(0, 800),
  };
}
