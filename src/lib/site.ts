import { randomUUID } from "node:crypto";
import { COUNTRIES, SERVICES, labelOf } from "./catalog";
import { sql, sqlOne } from "./db";
import { listKb } from "./kb";

export function clientKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function listPublishedPosts() {
  return sql<{ id: string; slug: string; title: string; body: string; author_name: string | null; created_at: string; is_sample: boolean }>(
    `select id, slug, title, body, author_name, created_at, is_sample from site_posts where status = 'published' order by created_at desc`,
  );
}

export async function listPublishedTestimonials() {
  return sql<{ id: string; display_name: string; body: string; rating: number | null; is_sample: boolean }>(
    `select id, display_name, body, rating, is_sample from site_testimonials where status = 'published' order by created_at desc`,
  );
}

export async function listPrices() {
  return sql<{ id: string; service: string; country: string; title: string; amount_eur: number; notes: string | null; is_sample: boolean }>(
    `select id, service, country, title, amount_eur, notes, is_sample from price_items order by country, service, title`,
  );
}

export async function listCountryGuides() {
  const articles = await listKb(null, null);
  return COUNTRIES.map((country) => ({
    id: country.id,
    label: country.label,
    services: SERVICES.filter((service) => (service.countries as readonly string[]).includes(country.id)).map((service) => service.label),
    articles: articles
      .filter((article) => article.country === country.id)
      .map((article) => ({
        id: article.id,
        title: article.title,
        visa_type: article.visa_type,
        requirements: article.requirements,
        documents: article.documents,
        timeline: article.timeline,
        fees: article.fees,
        sourced: article.sourced,
        is_sample: article.is_sample,
      })),
  }));
}

export async function listPublicFaqs() {
  const articles = await listKb(null, null);
  const faqs: { id: string; question: string; answer: string; country: string; sample: boolean }[] = [];
  for (const article of articles) {
    let raw: unknown = article.faqs;
    if (typeof article.faqs === "string") {
      try { raw = JSON.parse(article.faqs || "[]"); } catch { raw = []; }
    }
    const rows = Array.isArray(raw) ? raw : [];
    rows.forEach((item, index) => {
      const row = item as { q?: string; question?: string; a?: string; answer?: string };
      const question = String(row.q ?? row.question ?? "").trim();
      const answer = String(row.a ?? row.answer ?? "").trim();
      if (!question || !answer) return;
      faqs.push({
        id: `${article.id}-${index}`,
        question,
        answer,
        country: labelOf(COUNTRIES, article.country),
        sample: Boolean(article.is_sample) || !article.sourced,
      });
    });
  }
  return faqs;
}

export async function saveContact(input: { fullName: string; phone: string; subject: string; message: string }) {
  const fullName = input.fullName.trim().slice(0, 120);
  const message = input.message.trim().slice(0, 4000);
  if (!fullName || !message) return { ok: false as const, error: "نام و متن پیام لازم است." };
  const id = randomUUID();
  await sql(
    `insert into contact_messages (id, full_name, phone, subject, message) values ($1,$2,$3,$4,$5)`,
    [id, fullName, input.phone.trim().slice(0, 40) || null, input.subject.trim().slice(0, 160) || null, message],
  );
  return { ok: true as const, id };
}

export async function saveFeedback(input: { sessionQuality: number; npsScore: number; comment: string }) {
  const quality = Number(input.sessionQuality);
  const nps = Number(input.npsScore);
  if (!Number.isInteger(quality) || quality < 1 || quality > 5) return { ok: false as const, error: "امتیاز جلسه باید بین ۱ تا ۵ باشد." };
  if (!Number.isInteger(nps) || nps < 1 || nps > 10) return { ok: false as const, error: "امتیاز پیشنهاد باید بین ۱ تا ۱۰ باشد." };
  const id = randomUUID();
  await sql(
    `insert into feedback_responses (id, session_quality, nps_score, comment) values ($1,$2,$3,$4)`,
    [id, quality, nps, input.comment.trim().slice(0, 2000) || null],
  );
  return { ok: true as const, id };
}

export function scoreAssessment(input: { goal: string; country: string; language: string; funds: string }) {
  let score = 40;
  if (input.goal) score += 10;
  if (input.country) score += 10;
  if (input.language === "مدرک زبان دارم") score += 20;
  else if (input.language === "در حال آماده‌سازی") score += 10;
  if (input.funds === "تمکن آماده است") score += 20;
  else if (input.funds === "در حال تهیه") score += 8;
  score = Math.max(0, Math.min(100, score));
  const summary =
    score >= 75
      ? "پاسخ‌ها برای شروع بررسی کارشناس کافی است. این عدد شانس سفارت نیست."
      : "چند مورد هنوز ناقص است. کارشناس باید مدارک را جداگانه ببیند. این عدد شانس سفارت نیست.";
  return { score, summary };
}

export async function saveAssessment(input: { goal: string; country: string; language: string; funds: string }) {
  const scored = scoreAssessment(input);
  const id = randomUUID();
  await sql(
    `insert into assessments (id, goal, country, language_level, funds_note, score, summary) values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, input.goal.slice(0, 80), input.country.slice(0, 80), input.language.slice(0, 80), input.funds.slice(0, 80), scored.score, scored.summary],
  );
  return { id, ...scored };
}

export async function getAssessment(id: string) {
  return sqlOne<{ id: string; goal: string; country: string; language_level: string; funds_note: string; score: number; summary: string; created_at: string }>(
    `select id, goal, country, language_level, funds_note, score, summary, created_at from assessments where id = $1`,
    [id],
  );
}

export async function listRates() {
  return sql<{ currency: string; rate_irr: string; updated_at: string }>(`select currency, rate_irr::text, updated_at from currency_rates order by currency`);
}
