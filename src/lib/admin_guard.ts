import { json } from "./auth";
import { currentAccess } from "./access_context";
import { ensureAdminSeed } from "./access";

export async function requireAdminPanel() {
  await ensureAdminSeed();
  const access = currentAccess();
  if (!access?.adminPanel) return json({ error: "پنل مدیریت فقط برای مدیر سیستم است" }, 403);
  return null;
}
