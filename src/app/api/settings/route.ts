import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { MODELS } from "@/lib/catalog";
import { currentModel, geminiKeyPresent, MISSING_KEY_MESSAGE } from "@/lib/gemini";
import { staffAccess } from "@/lib/os";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.role === "viewer") return json({ error: "دسترسی تنظیمات را ندارید" }, 403);
    return json({
      model: await currentModel(),
      models: MODELS,
      geminiConfigured: geminiKeyPresent(),
      missingMessage: geminiKeyPresent() ? null : MISSING_KEY_MESSAGE,
    });
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم می‌تواند مدل را عوض کند" }, 403);
    const body = (await request.json().catch(() => null)) as { model?: string } | null;
    const model = String(body?.model ?? "");
    if (!MODELS.some((m) => m.id === model)) return json({ error: "مدل نامعتبر است" }, 400);
    await sql("update app_settings set gemini_model = $1, updated_at = now() where id = 1", [model]);
    return json({ model });
  });
}
