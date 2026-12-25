import { json, requireStaff } from "@/lib/auth";
import { sessionAccount, setAccountPassword } from "@/lib/app_session";
import { staffAccess } from "@/lib/os";

export async function POST(request: Request) {
  const staff = await requireStaff(request);
  if (staff instanceof Response) return staff;
  const access = await staffAccess(staff);
  if (!access.owner) return json({ error: "فقط مالک می‌تواند رمز ورود برنامه را از اینجا بگذارد" }, 403);
  const account = await sessionAccount(request);
  if (!account) return json({ error: "ورود لازم است" }, 401);
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const result = await setAccountPassword(account.id, String(body?.password ?? ""));
  if (!result.ok) return json({ error: result.error }, 400);
  return json({ ok: true });
}
