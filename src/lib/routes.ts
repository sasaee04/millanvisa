export const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/forgot",
  "/book",
  "/apply",
  "/track",
  "/welcome",
  "/contact",
  "/blog",
  "/testimonials",
  "/pricing",
  "/countries",
  "/assessment",
  "/feedback",
  "/faq",
];

export function isPublicPath(pathname: string) {
  return (
    pathname.startsWith("/p/") ||
    pathname.startsWith("/pay/") ||
    pathname.startsWith("/finance/invoices/") ||
    pathname.startsWith("/finance/receipts/") ||
    pathname.startsWith("/blog/") ||
    pathname.startsWith("/assessment/") ||
    PUBLIC_PATHS.includes(pathname)
  );
}

export function isApplicantPath(pathname: string) {
  return pathname === "/me" || pathname.startsWith("/me/");
}

export function isAuthPath(pathname: string) {
  return pathname === "/login" || pathname === "/register" || pathname === "/forgot";
}
