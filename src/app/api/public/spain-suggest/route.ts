import { json } from "@/lib/auth";
import { generateGemini, geminiKeyPresent, rateLimit } from "@/lib/gemini";
import { maskSensitive } from "@/lib/mask";
import { listSpainServices, matchSpainService } from "@/lib/spain_home";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`spain-suggest:${ip}`, 8, 10 * 60 * 1000)) {
    return json({ error: "تعداد درخواست زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as { goal?: string } | null;
  const goal = String(body?.goal ?? "").trim().slice(0, 180);
  const services = await listSpainServices();
  const matched = matchSpainService(goal, services);
  if (!geminiKeyPresent()) {
    return json({ configured: false, suggestion: null, service: matched?.name ?? null, labelled: false });
  }
  const catalog = services.map((item) => item.name).join("، ") || "مسیری ثبت نشده";
  const result = await generateGemini({
    system: "فقط از فهرست خدمات داده‌شده یک خدمت اسپانیا را انتخاب کن. یک جمله فارسی بنویس. درصد موفقیت، آمار سفارت و ویزای طلایی ننویس. صدور ویزا را تضمین نکن.",
    user: maskSensitive(`هدف: ${goal || "نامشخص"}\nخدمات کاتالوگ: ${catalog}`),
  });
  if (!result.ok) return json({ configured: true, suggestion: null, service: matched?.name ?? null, labelled: false, error: result.error });
  return json({
    configured: true,
    suggestion: result.text.slice(0, 220),
    service: matched?.name ?? null,
    labelled: true,
  });
}
