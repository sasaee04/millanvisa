import { json } from "@/lib/auth";
import { applyForService } from "@/lib/intake_public";
import { rateLimit } from "@/lib/gemini";

function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function POST(request: Request) {
  if (!rateLimit(`apply:${clientKey(request)}`, 6, 10 * 60 * 1000)) {
    return json({ error: "تعداد ثبت درخواست زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const mobile = String(body?.mobile ?? "");
  if (!rateLimit(`apply-phone:${mobile}`, 3, 60 * 60 * 1000)) {
    return json({ error: "برای این شماره چند درخواست ثبت شده است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const result = await applyForService({
    fullName: String(body?.full_name ?? ""),
    mobile,
    email: body?.email ? String(body.email) : null,
    processKey: String(body?.process_key ?? ""),
    formData: body?.form_data && typeof body.form_data === "object" ? (body.form_data as Record<string, unknown>) : {},
  });
  if (!result.ok) return json({ error: result.error }, result.status);
  return json(result);
}
