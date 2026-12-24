import { json } from "@/lib/auth";
import { listCatalog } from "@/lib/intake_public";
import { rateLimit } from "@/lib/gemini";

export async function GET(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`public-services:${forwarded}`, 30, 10 * 60 * 1000)) return json({ error: "تعداد درخواست زیاد است" }, 429);
  const services = await listCatalog(true);
  return json({
    services: services.map((item) => ({
      process_key: item.process_key,
      name: item.name,
      description: item.description,
      service: item.service,
      country: item.country,
      form_schema: item.form_schema,
      is_sample: item.is_sample,
    })),
  });
}
