import { actorName, json, requireStaff, type StaffIdentity } from "./auth";
import { pendingSessionCookie, runWithSessionCookie } from "./app_session";
import { rateLimit } from "./gemini";

function withSessionCookie(response: Response) {
  const cookie = pendingSessionCookie();
  if (!cookie) return response;
  const headers = new Headers(response.headers);
  headers.append("set-cookie", cookie);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export async function withStaff(
  request: Request,
  handler: (staff: StaffIdentity) => Promise<Response>,
  options?: { ai?: boolean },
) {
  return runWithSessionCookie(async () => {
    const response = await withStaffInner(request, handler, options);
    return withSessionCookie(response);
  });
}

async function withStaffInner(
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
    const { staffAccess } = await import("./os");
    const { buildAccess } = await import("./access");
    const { runWithAccess } = await import("./access_context");
    const base = await staffAccess(staff);
    const access = await buildAccess({
      staffId: base.staffId,
      staffName: base.staffName,
      orgUnitId: base.orgUnitId,
      realRole: base.realRole,
      role: base.role,
      owner: base.owner,
      preview: base.preview,
      method: request.method,
    });
    const response = await runWithAccess(access, () => handler(staff));
    const path = new URL(request.url).pathname;
    if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method) && response.ok && path !== "/api/jobs" && path !== "/api/push") {
      const { writeAudit } = await import("./audit");
      await writeAudit({
        actor: staffActor(staff),
        action: request.method,
        entity: path,
        summary: "تغییر در سامانه ثبت شد",
      }).catch(() => undefined);
    }
    return response;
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
