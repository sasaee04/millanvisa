import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { publicVapidKey, savePushSubscription } from "@/lib/push";
import { currentRole } from "@/lib/os";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    if ((await currentRole(staff)) === "viewer") return json({ error: "دسترسی تنظیمات را ندارید" }, 403);
    return json({ publicKey: await publicVapidKey() });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    if ((await currentRole(staff)) === "viewer") return json({ error: "دسترسی تنظیمات را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | null;
    if (!body?.endpoint || !body.keys?.p256dh || !body.keys.auth) return json({ error: "اشتراک اعلان ناقص است" }, 400);
    await savePushSubscription({ email: staff.email, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth });
    return json({ ok: true });
  });
}
