import { json } from "@/lib/auth";
import { registerApplicant } from "@/lib/app_session";
import { rateLimit } from "@/lib/gemini";

function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function POST(request: Request) {
  if (!rateLimit(`register:${clientKey(request)}`, 20, 15 * 60 * 1000)) {
    return json({ error: "تعداد ثبت‌نام زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as {
    full_name?: string;
    phone?: string;
    email?: string;
    password?: string;
  } | null;
  const result = await registerApplicant(
    {
      fullName: String(body?.full_name ?? ""),
      phone: String(body?.phone ?? ""),
      email: body?.email ? String(body.email) : "",
      password: String(body?.password ?? ""),
    },
    request,
  );
  if (!result.ok) return json({ error: result.error }, result.status);
  const response = json({ ok: true, home: result.home, name: result.account?.full_name ?? "" }, 201);
  response.headers.append("set-cookie", result.cookie);
  return response;
}
