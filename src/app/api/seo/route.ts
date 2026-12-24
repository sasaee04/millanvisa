import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/roles";

const PAGES = [
  "https://milan-visa.com/",
  "https://milan-visa.com/blog/",
];

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff.email);
    if (!can(role, "marketing") && role !== "admin") return json({ error: "دسترسی سئو ندارید" }, 403);
    const reports = [];
    for (const url of PAGES) {
      try {
        const started = Date.now();
        const response = await fetch(url, { redirect: "follow" });
        const html = await response.text();
        const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
        const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ?? "";
        const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1].replace(/<[^>]+>/g, "").trim()).filter(Boolean);
        const h2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].length;
        reports.push({
          url,
          status: response.status,
          ms: Date.now() - started,
          title,
          description,
          h1,
          h2,
          hasSchema: /application\/ld\+json/i.test(html),
          hints: [
            title ? null : "عنوان صفحه خالی است",
            description ? null : "توضیح متا پیدا نشد",
            h1.length === 1 ? null : "تعداد H1 باید یک باشد",
            /application\/ld\+json/i.test(html) ? null : "اسکیما پیدا نشد",
          ].filter(Boolean),
        });
      } catch {
        reports.push({ url, status: 0, hints: ["صفحه خوانده نشد"] });
      }
    }
    const keywords = [
      "ویزای توریستی اسپانیا",
      "اقامت تمکن مالی اسپانیا",
      "دیجیتال نومد اسپانیا",
      "گلدن ویزای یونان",
      "ثبت شرکت دبی",
      "ویزای توریستی انگلیس",
      "تمکن مالی فرانسه",
      "اقامت سوئیس",
    ];
    let internalLinks: string[] = [];
    try {
      const home = await fetch("https://milan-visa.com/");
      const html = await home.text();
      internalLinks = [...html.matchAll(/href=["'](https:\/\/milan-visa\.com\/[^"']+|\/[^"']+)["']/gi)]
        .map((match) => match[1])
        .filter((href, index, all) => all.indexOf(href) === index)
        .slice(0, 20);
    } catch {
      internalLinks = [];
    }
    return json({ reports, keywords, internalLinks });
  });
}
