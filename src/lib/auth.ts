import { getIdentity } from "../../cursor/identity.js";
import { sessionAccount } from "./app_session";
import { sqlOne } from "./db";

export type StaffIdentity = {
  sub: string;
  email: string;
  name: string;
  kind: string;
  userId: number;
  ownerUserId?: number;
};

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function requireStaff(request: Request): Promise<StaffIdentity | Response> {
  const account = await sessionAccount(request);
  if (account?.kind === "applicant") return json({ error: "این بخش فقط برای کارکنان است" }, 403);
  if (account?.kind === "staff" && account.staff_id) {
    const staff = await sqlOne<{
      id: string;
      full_name: string | null;
      email: string | null;
      identity_sub: string | null;
      identity_user_id: number | null;
      active: boolean;
    }>("select id, full_name, email, identity_sub, identity_user_id, active from staff_members where id = $1", [account.staff_id]);
    if (!staff?.active) return json({ error: "ورود لازم است" }, 401);
    return {
      sub: staff.identity_sub || `staff:${staff.id}`,
      email: staff.email || account.email || "",
      name: staff.full_name || account.full_name,
      kind: "person",
      userId: staff.identity_user_id || 0,
    };
  }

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
    const { isPlatformOwner } = await import("./os");
    if (await isPlatformOwner(ref)) {
      // Page entry signs the owner in through /api/auth/bridge.
      // Staff APIs still accept the platform owner identity so the owner is never locked out.
      return ref;
    }
  }

  return json({ error: "ورود لازم است" }, 401);
}

export function actorName(staff: StaffIdentity) {
  return staff.name || "کارشناس";
}
