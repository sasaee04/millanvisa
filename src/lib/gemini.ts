import { MODELS } from "./catalog";
import { sqlOne } from "./db";
import { maskSensitive } from "./mask";

export const MISSING_KEY_MESSAGE =
  "کلید هوش مصنوعی روی سرور تنظیم نشده است. تا وقتی GEMINI_API_KEY در بخش Secrets وارد شود، پیش‌نویس‌ها ساخته نمی‌شوند. قیف، پرونده‌ها و داده‌های نمونه همچنان کار می‌کنند.";

const ALLOWED = new Set<string>(MODELS.map((m) => m.id));

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

export function geminiKeyPresent() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function currentModel() {
  const row = await sqlOne<{ gemini_model: string }>("select gemini_model from app_settings where id = 1");
  const model = row?.gemini_model ?? "gemini-flash-lite-latest";
  return ALLOWED.has(model as (typeof MODELS)[number]["id"]) ? model : "gemini-flash-lite-latest";
}

export async function generateGemini(options: {
  system: string;
  user: string;
  images?: { mime: string; data: string }[];
  json?: boolean;
}): Promise<{ ok: true; text: string; model: string } | { ok: false; error: string; missingKey?: boolean }> {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!key) return { ok: false, error: MISSING_KEY_MESSAGE, missingKey: true };

  const model = await currentModel();
  const parts: GeminiPart[] = [{ text: maskSensitive(options.user) }];
  for (const image of options.images ?? []) {
    parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  }

  const body = {
    systemInstruction: { parts: [{ text: maskSensitive(options.system) }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 4096,
      ...(options.json ? { responseMimeType: "application/json" } : {}),
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: { message?: string; status?: string };
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        }
      | null;
    if (!response.ok) {
      const message = payload?.error?.message || `خطای Gemini (${response.status})`;
      return { ok: false, error: sanitizeGeminiError(message) };
    }
    const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n").trim() ?? "";
    if (!text) return { ok: false, error: "پاسخ خالی از مدل دریافت شد. دوباره تلاش کنید." };
    return { ok: true, text, model };
  } catch (error) {
    const message = error instanceof Error ? error.message : "ارتباط با Gemini برقرار نشد";
    return { ok: false, error: sanitizeGeminiError(message) };
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeGeminiError(message: string) {
  return message.replace(/key=[^&\s]+/gi, "key=***").slice(0, 400);
}

const hits = new Map<string, number[]>();

export function rateLimit(sub: string, limit = 40, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(sub) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return false;
  recent.push(now);
  hits.set(sub, recent);
  return true;
}
