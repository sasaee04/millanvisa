import { getIdentity } from "../../../../../cursor/identity.js";
import { createSession, ensureStaffAccount, homeFor, pendingSessionCookie, runWithSessionCookie, sessionAccount } from "@/lib/app_session";
import { sqlOne } from "@/lib/db";
import { isPlatformOwner, staffAccess } from "@/lib/os";

export async function GET(request: Request) {
  return runWithSessionCookie(async () => {
    const url = new URL(request.url);
    const next = url.searchParams.get("next") || "/";
    const safeNext = next.startsWith("/") ? next : "/";
    const account = await sessionAccount(request);
    if (account) return redirectTo(homeFor(account.kind));
    const identity = await getIdentity(request);
    if (identity.verified) {
      const ref = {
        sub: identity.sub,
        email: identity.email ?? "",
        name: identity.name || identity.email || "کارشناس",
        kind: identity.kind,
        userId: identity.kind === "person" ? identity.userId : 0,
        ownerUserId: identity.kind === "key" ? identity.ownerUserId : undefined,
      };
      if (await isPlatformOwner(ref)) {
        const access = await staffAccess(ref);
        if (access.staffId) {
          const staff = await sqlOne<{ id: string; full_name: string | null; email: string | null; phone: string | null }>(
            "select id, full_name, email, phone from staff_members where id = $1",
            [access.staffId],
          );
          if (staff) {
            const ownerAccount = await ensureStaffAccount(staff);
            await createSession(ownerAccount.id, request);
            return redirectTo(safeNext.startsWith("/me") ? "/crm" : safeNext, pendingSessionCookie());
          }
        }
      }
    }
    return redirectTo(`/login?next=${encodeURIComponent(safeNext)}`);
  });
}

function redirectTo(path: string, cookie?: string) {
  const headers = new Headers({ Location: path });
  if (cookie) headers.append("set-cookie", cookie);
  return new Response(null, { status: 307, headers });
}
