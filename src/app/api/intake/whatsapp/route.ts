import { createHmac, timingSafeEqual } from "node:crypto";
import { json } from "@/lib/auth";
import { ingestWhatsAppPayload } from "@/lib/whatsapp";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function webhookAllowed(request: Request, raw: string) {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";
  const headerToken = request.headers.get("x-milan-token") ?? "";
  const signature = request.headers.get("x-hub-signature-256") ?? "";
  if (appSecret && signature.startsWith("sha256=")) {
    const expected = `sha256=${createHmac("sha256", appSecret).update(raw).digest("hex")}`;
    if (safeEqual(signature, expected)) return true;
  }
  if (verifyToken && headerToken && safeEqual(headerToken, verifyToken)) return true;
  if (!appSecret && !verifyToken && !process.env.WHATSAPP_TOKEN?.trim()) return true;
  return false;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return json({ error: "تأیید وب‌هوک واتس‌اپ ناموفق بود" }, 403);
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!webhookAllowed(request, raw)) return json({ error: "امضای وب‌هوک واتس‌اپ نادرست است" }, 401);
  const payload = (() => {
    try {
      return JSON.parse(raw) as { entry?: unknown };
    } catch {
      return null;
    }
  })();
  if (!payload || !Array.isArray(payload.entry)) return json({ error: "بدنه نامعتبر" }, 400);
  const created = await ingestWhatsAppPayload(payload);
  return json({ ok: true, created });
}
