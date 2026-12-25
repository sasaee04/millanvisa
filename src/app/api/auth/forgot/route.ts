import { json } from "@/lib/auth";
import { findAccount } from "@/lib/app_session";
import { rateLimit } from "@/lib/gemini";

const MESSAGE =
  "اگر حساب کارمند باشد، مدیر سامانه رمز را بازنشانی می‌کند. اگر متقاضی باشید با پشتیبانی تماس بگیرید. ارسال پیامک یا ایمیل هنوز فعال نیست.";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000)) {
    return json({ error: "تعداد درخواست زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as { username?: string } | null;
  const username = String(body?.username ?? "").trim();
  if (username) await findAccount(username);
  return json({ ok: true, message: MESSAGE });
}
