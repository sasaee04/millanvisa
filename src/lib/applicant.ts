import { json } from "./auth";
import { sessionAccount, type AppAccount } from "./app_session";

export async function requireApplicant(request: Request): Promise<AppAccount | Response> {
  const account = await sessionAccount(request);
  if (!account) return json({ error: "ورود لازم است" }, 401);
  if (account.kind !== "applicant") return json({ error: "این بخش فقط برای متقاضی است" }, 403);
  if (!account.lead_id) return json({ error: "پرونده متقاضی پیدا نشد" }, 404);
  return account;
}
