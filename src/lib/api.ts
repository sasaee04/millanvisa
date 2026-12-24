import { actorName, json, requireStaff, type StaffIdentity } from "./auth";
import { rateLimit } from "./gemini";

export async function withStaff(
  request: Request,
  handler: (staff: StaffIdentity) => Promise<Response>,
  options?: { ai?: boolean },
) {
  const staff = await requireStaff(request);
  if (staff instanceof Response) return staff;
  if (options?.ai && !rateLimit(staff.sub)) {
    return json({ error: "تعداد درخواست هوش مصنوعی زیاد است. چند دقیقه بعد دوباره تلاش کنید." }, 429);
  }
  try {
    return await handler(staff);
  } catch (error) {
    const message = error instanceof Error ? error.message : "خطای داخلی";
    return json({ error: message }, 500);
  }
}

export function staffActor(staff: StaffIdentity) {
  return actorName(staff);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID.test(value);
}
