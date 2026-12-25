import { json } from "@/lib/auth";
import { rateLimit } from "@/lib/gemini";
import {
  clientKey,
  getAssessment,
  listCountryGuides,
  listPrices,
  listPublicFaqs,
  listPublishedPosts,
  listPublishedTestimonials,
  listRates,
  saveAssessment,
  saveContact,
  saveFeedback,
} from "@/lib/site";
import { sqlOne } from "@/lib/db";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "";
  if (view === "blog") return json({ posts: await listPublishedPosts() });
  if (view === "post") {
    const slug = url.searchParams.get("slug") ?? "";
    const post = await sqlOne(`select id, slug, title, body, author_name, created_at, is_sample from site_posts where slug = $1 and status = 'published'`, [slug]);
    if (!post) return json({ error: "مطلب پیدا نشد" }, 404);
    return json({ post });
  }
  if (view === "testimonials") return json({ items: await listPublishedTestimonials() });
  if (view === "pricing") return json({ prices: await listPrices() });
  if (view === "countries") return json({ countries: await listCountryGuides() });
  if (view === "faq") return json({ faqs: await listPublicFaqs() });
  if (view === "rates") return json({ rates: await listRates() });
  if (view === "assessment") {
    const id = url.searchParams.get("id") ?? "";
    const row = await getAssessment(id);
    if (!row) return json({ error: "نتیجه پیدا نشد" }, 404);
    return json({ assessment: row });
  }
  return json({ error: "نما ناشناخته است" }, 400);
}

export async function POST(request: Request) {
  if (!rateLimit(`site:${clientKey(request)}`, 8, 10 * 60 * 1000)) {
    return json({ error: "تعداد ارسال زیاد است. کمی بعد دوباره تلاش کنید." }, 429);
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const kind = String(body?.kind ?? "");
  if (kind === "contact") {
    const result = await saveContact({
      fullName: String(body?.full_name ?? ""),
      phone: String(body?.phone ?? ""),
      subject: String(body?.subject ?? ""),
      message: String(body?.message ?? ""),
    });
    if (!result.ok) return json({ error: result.error }, 400);
    return json({ ok: true });
  }
  if (kind === "feedback") {
    const result = await saveFeedback({
      sessionQuality: Number(body?.session_quality),
      npsScore: Number(body?.nps_score),
      comment: String(body?.comment ?? ""),
    });
    if (!result.ok) return json({ error: result.error }, 400);
    return json({ ok: true });
  }
  if (kind === "assessment") {
    const saved = await saveAssessment({
      goal: String(body?.goal ?? ""),
      country: String(body?.country ?? ""),
      language: String(body?.language ?? ""),
      funds: String(body?.funds ?? ""),
    });
    return json(saved);
  }
  return json({ error: "نوع ارسال ناشناخته است" }, 400);
}
