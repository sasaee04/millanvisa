import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { bpmsStatus } from "@/lib/bpms";
import { staffAccess } from "@/lib/os";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم اتصال را می‌بیند" }, 403);
    return json(await bpmsStatus());
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const access = await staffAccess(staff);
    if (access.realRole !== "admin") return json({ error: "فقط مدیر سیستم اتصال را تغییر می‌دهد" }, 403);
    const body = (await request.json().catch(() => null)) as { baseUrl?: string } | null;
    const baseUrl = String(body?.baseUrl ?? "").trim().slice(0, 200);
    if (baseUrl && !/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/.*)?$/i.test(baseUrl)) {
      return json({ error: "نشانی باید با https شروع شود" }, 400);
    }
    await sql("update app_settings set operaton_base_url = $1 where id = 1", [baseUrl || null]);
    return json(await bpmsStatus());
  });
}
