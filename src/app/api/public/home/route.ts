import { json } from "@/lib/auth";
import { geminiKeyPresent, rateLimit } from "@/lib/gemini";
import { spainHomeModel } from "@/lib/spain_home";

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`public-home:${ip}`, 40, 10 * 60 * 1000)) return json({ error: "تعداد درخواست زیاد است" }, 429);
  const model = await spainHomeModel();
  return json({ ...model, gemini: geminiKeyPresent() });
}
