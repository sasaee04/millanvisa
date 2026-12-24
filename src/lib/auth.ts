import { requireIdentity as requireCursorIdentity } from "../../cursor/identity.js";

export type StaffIdentity = {
  sub: string;
  email: string;
  name: string;
  kind: string;
  userId: number;
  ownerUserId?: number;
};

export async function requireStaff(request: Request): Promise<StaffIdentity | Response> {
  const identity = await requireCursorIdentity(request);
  if (identity instanceof Response) return identity;
  return {
    sub: identity.sub,
    email: identity.email ?? "",
    name: identity.name || identity.email || "کارشناس",
    kind: identity.kind,
    userId: identity.kind === "person" ? identity.userId : 0,
    ownerUserId: identity.kind === "key" ? identity.ownerUserId : undefined,
  };
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function actorName(staff: StaffIdentity) {
  return staff.name || "کارشناس";
}
