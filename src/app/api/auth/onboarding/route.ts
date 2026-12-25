import { json } from "@/lib/auth";
import { sessionAccount } from "@/lib/app_session";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  const account = await sessionAccount(request);
  if (!account) return json({ error: "ورود لازم است" }, 401);
  await sql("update app_accounts set onboarding_done = true, updated_at = now() where id = $1", [account.id]);
  return json({ ok: true });
}
