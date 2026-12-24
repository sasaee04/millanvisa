export function publicOrigin(request: Request) {
  const origin = request.headers.get("origin")?.trim();
  if (origin && /^https?:\/\/[^/]+$/i.test(origin)) return origin;
  const referer = request.headers.get("referer")?.trim();
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      /* نشانی مبدأ از سربرگ خوانده نشد */
    }
  }
  return new URL(request.url).origin;
}
