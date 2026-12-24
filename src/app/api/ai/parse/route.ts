import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { generateGemini, geminiKeyPresent } from "@/lib/gemini";
import { fallbackParse } from "@/lib/parse-fallback";
import { PARSE_SYSTEM } from "@/lib/skills";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/roles";

export async function POST(request: Request) {
  return withStaff(
    request,
    async (staff) => {
      const role = await currentRole(staff);
      if (!canAny(role, ["crm", "intake"])) return json({ error: "دسترسی استخراج سرنخ را ندارید" }, 403);
      const body = (await request.json().catch(() => null)) as { text?: string } | null;
      const text = String(body?.text ?? "").trim();
      if (!text) return json({ error: "متنی برای استخراج نیست" }, 400);
      if (text.length > 8000) return json({ error: "متن خیلی طولانی است" }, 400);

      if (!geminiKeyPresent()) {
        return json({ fields: fallbackParse(text), source: "fallback", missingKey: true });
      }
      const result = await generateGemini({ system: PARSE_SYSTEM, user: text, json: true });
      if (!result.ok) {
        return json({ fields: fallbackParse(text), source: "fallback", warning: result.error });
      }
      try {
        const fields = JSON.parse(result.text) as Record<string, unknown>;
        return json({ fields, source: "gemini", model: result.model });
      } catch {
        return json({ fields: fallbackParse(text), source: "fallback", warning: "خروجی مدل قابل خواندن نبود" });
      }
    },
    { ai: true },
  );
}
