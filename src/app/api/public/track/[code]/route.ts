import { json } from "@/lib/auth";
import { trackRequest } from "@/lib/intake_public";
import { rateLimit } from "@/lib/gemini";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`track:${forwarded}`, 20, 10 * 60 * 1000)) return json({ error: "تعداد پیگیری زیاد است" }, 429);
  const { code } = await context.params;
  const tracked = await trackRequest(code);
  if (!tracked) return json({ error: "درخواستی با این کد رهگیری پیدا نشد" }, 404);
  return json(tracked);
}
