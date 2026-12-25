import { json } from "@/lib/auth";
import { loginWithPassword, LOGIN_ERROR } from "@/lib/app_session";
import { rateLimit } from "@/lib/gemini";

function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function POST(request: Request) {
  if (!rateLimit(`login:${clientKey(request)}`, 20, 15 * 60 * 1000)) {
    return json({ error: LOGIN_ERROR }, 429);
  }
  const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
  const username = String(body?.username ?? "").trim();
  const password = String(body?.password ?? "");
  if (!username || !password) return json({ error: LOGIN_ERROR }, 401);
  if (!rateLimit(`login-user:${username.toLowerCase()}`, 10, 15 * 60 * 1000)) {
    return json({ error: LOGIN_ERROR }, 429);
  }
  const result = await loginWithPassword(username, password, request);
  if (!result.ok) return json({ error: result.error }, result.status);
  const response = json({ ok: true, home: result.home, kind: result.account.kind, name: result.account.full_name });
  response.headers.append("set-cookie", result.cookie);
  return response;
}
