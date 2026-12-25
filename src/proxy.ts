import { NextResponse, type NextRequest } from "next/server";
import { isApplicantPath, isPublicPath } from "@/lib/routes";

const SESSION_COOKIE = "mv_session";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-mv-path", path);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (path.startsWith("/api/") || path.startsWith("/_next/") || path.includes(".")) return response;
  if (isPublicPath(path)) return response;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const bridge = new URL("/api/auth/bridge", request.url);
    bridge.searchParams.set("next", path);
    return NextResponse.redirect(bridge);
  }
  if (isApplicantPath(path)) return response;
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
