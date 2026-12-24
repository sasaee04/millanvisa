import { randomBytes } from "node:crypto";

export function newLinkToken() {
  return randomBytes(32).toString("base64url");
}

export function isLinkToken(token: string) {
  return /^[A-Za-z0-9_-]{32,86}$/.test(token);
}

export function clientAddress(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
