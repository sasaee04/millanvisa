import { sql } from "./db";

export type KbArticle = {
  id: string;
  country: string;
  visa_type: string;
  title: string;
  requirements: string | null;
  documents: string | null;
  timeline: string | null;
  fees: string | null;
  faqs: unknown;
  source_url: string | null;
  sourced: boolean;
  review_note: string | null;
  is_sample: boolean;
};

export async function listKb(country?: string | null, visaType?: string | null) {
  if (country && visaType) {
    return sql<KbArticle>("select * from kb_articles where country = $1 and visa_type = $2 order by title", [country, visaType]);
  }
  if (country) return sql<KbArticle>("select * from kb_articles where country = $1 order by visa_type, title", [country]);
  return sql<KbArticle>("select * from kb_articles order by country, visa_type, title");
}

export async function kbGrounding(country?: string | null, visaType?: string | null) {
  const articles = await listKb(country, visaType);
  const picked = articles.length ? articles : await listKb();
  return picked
    .slice(0, 8)
    .map((article) => {
      const cite = article.sourced ? `منبع: ${article.source_url ?? "milan-visa.com"}` : "نمونه/نیاز به تأیید";
      return [
        `مقاله: ${article.title} [${cite}]`,
        `شرایط: ${article.requirements ?? "—"}`,
        `مدارک: ${article.documents ?? "—"}`,
        `زمان‌بندی: ${article.timeline ?? "—"}`,
        `هزینه: ${article.fees ?? "—"}`,
        `باید در پاسخ نام مقاله «${article.title}» را ذکر کنی.`,
      ].join("\n");
    })
    .join("\n\n");
}
