import { STAGES, labelOf } from "./catalog";
import { sql, sqlOne } from "./db";
import { listCatalog } from "./intake_public";

export type SpainService = {
  process_key: string;
  name: string;
  description: string | null;
  service: string;
  is_sample: boolean;
};

export type SpainRouteCard = {
  city: string;
  route: string;
  visa: string;
  status: string;
  sample: boolean;
  example: boolean;
};

export type SpainStat = {
  value: string;
  label: string;
  numeric: boolean;
};

const CITIES = ["مادرید", "بارسلونا", "والنسیا"] as const;
const CITY_SERVICES = ["tourist", "student", "nomad"] as const;

export function isGoldenVisa(name: string, service = "") {
  const text = `${name} ${service}`.toLowerCase();
  return text.includes("golden") || text.includes("گلدن") || text.includes("طلایی");
}

export function matchSpainService(goal: string, services: SpainService[]) {
  const text = goal.trim();
  const rules: { keys: string[]; service: string }[] = [
    { keys: ["تحصیل", "دانشجو", "دانشگاه", "student"], service: "student" },
    { keys: ["کار", "شغل", "استخدام", "work"], service: "work" },
    { keys: ["خانواده", "همسر", "الحاق", "family"], service: "family" },
    { keys: ["توریست", "گردش", "سفر", "tourist"], service: "tourist" },
    { keys: ["نومد", "دورکار", "nomad"], service: "nomad" },
    { keys: ["تمکن", "اقامت", "غیرانتفاعی", "financial"], service: "financial" },
  ];
  for (const rule of rules) {
    if (rule.keys.some((key) => text.includes(key))) {
      const hit = services.find((item) => item.service === rule.service);
      if (hit) return hit;
    }
  }
  return services[0] ?? null;
}

export function statOrClaim(count: number, numericLabel: string, claimValue: string, claimLabel: string): SpainStat {
  if (count >= 3) return { value: String(count), label: numericLabel, numeric: true };
  return { value: claimValue, label: claimLabel, numeric: false };
}

export async function listSpainServices() {
  const rows = await listCatalog(true);
  return rows
    .filter((row) => row.country === "spain" && !isGoldenVisa(row.name, row.service))
    .map((row) => ({
      process_key: row.process_key,
      name: row.name,
      description: row.description,
      service: row.service,
      is_sample: row.is_sample,
    }));
}

export async function spainHomeModel() {
  const services = await listSpainServices();
  const active = await sqlOne<{ n: number }>(
    `select count(*)::int as n from cases where is_sample = false and outcome = 'pending' and stage <> 'lost'`,
  );
  const stages = await sql<{ service: string | null; stage: string; n: number }>(
    `select service, stage, count(*)::int as n
     from cases
     where is_sample = false and country = 'spain' and outcome = 'pending' and stage <> 'lost'
     group by service, stage
     order by n desc, stage`,
  );

  const used = new Set<string>();
  const cards: SpainRouteCard[] = services.length
    ? CITIES.slice(0, Math.min(3, Math.max(2, services.length))).map((city, index) => {
        const preferred = services.find((item) => item.service === CITY_SERVICES[index] && !used.has(item.process_key));
        const item = preferred ?? services.find((row) => !used.has(row.process_key)) ?? services[index % services.length];
        used.add(item.process_key);
        const stage = stages.find((row) => row.service === item.service);
        return {
          city,
          route: `تهران ➔ ${city}`,
          visa: item.name,
          status: stage ? `وضعیت پرونده‌های فعال: ${labelOf(STAGES, stage.stage)}` : "وضعیت: مسیر کاتالوگ · دوقلوی دیجیتال",
          sample: item.is_sample,
          example: false,
        };
      })
    : CITIES.slice(0, 2).map((city) => ({
        city,
        route: `تهران ➔ ${city}`,
        visa: "مسیر اسپانیا هنوز در کاتالوگ ثبت نشده",
        status: "نمونه · بدون داده واقعی",
        sample: true,
        example: true,
      }));

  const stats: SpainStat[] = [
    statOrClaim(active?.n ?? 0, "پرونده فعال", "پیگیری پرونده", "وضعیت واقعی در پنل متقاضی"),
    statOrClaim(services.length, "مسیر اسپانیا در کاتالوگ", "کاتالوگ اسپانیا", "مسیرها را مالک ویرایش می‌کند"),
    { value: "۲۴/۷", label: "دستیار هوشمند", numeric: false },
  ];

  return { services, cards, stats, activeCases: active?.n ?? 0 };
}
