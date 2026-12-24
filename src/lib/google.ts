import { createSign } from "node:crypto";

export type Ga4Report = {
  mode: "live" | "demo";
  note: string;
  sessions: number;
  users: number;
  conversions: number;
  sources: { source: string; sessions: number; conversions: number }[];
};

export type AdsReport = {
  mode: "live" | "demo";
  note: string;
  campaigns: { name: string; clicks: number; cost: number; conversions: number }[];
};

const DEMO_GA4: Ga4Report = {
  mode: "demo",
  note: "داده نمونه ترافیک. برای اتصال زنده GA4_PROPERTY_ID و GA4_CREDENTIALS_JSON لازم است.",
  sessions: 18420,
  users: 12940,
  conversions: 186,
  sources: [
    { source: "google / organic", sessions: 6420, conversions: 54 },
    { source: "instagram / social", sessions: 4180, conversions: 61 },
    { source: "google / cpc", sessions: 2910, conversions: 38 },
    { source: "telegram / social", sessions: 1640, conversions: 19 },
    { source: "direct", sessions: 3270, conversions: 14 },
  ],
};

const DEMO_ADS: AdsReport = {
  mode: "demo",
  note: "برنامه نمونه Google Ads. برای داده زنده توکن توسعه‌دهنده، شناسه مشتری و OAuth لازم است.",
  campaigns: [
    { name: "تمکن مالی اسپانیا", clicks: 820, cost: 640, conversions: 22 },
    { name: "گلدن ویزای یونان", clicks: 540, cost: 910, conversions: 11 },
    { name: "نومد اسپانیا", clicks: 310, cost: 280, conversions: 9 },
  ],
};

function b64url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

async function serviceAccountToken(raw: string, scope: string) {
  const creds = JSON.parse(raw) as { client_email?: string; private_key?: string; client_id?: string; client_secret?: string; refresh_token?: string };
  if (creds.refresh_token && creds.client_id && creds.client_secret) {
    return refreshToken(creds.client_id, creds.client_secret, creds.refresh_token);
  }
  if (!creds.client_email || !creds.private_key) throw new Error("ساختار اعتبارنامه GA4 نامعتبر است");
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: creds.client_email,
      scope,
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${signer.sign(creds.private_key).toString("base64url")}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("توکن GA4 گرفته نشد");
  return payload.access_token;
}

async function refreshToken(clientId: string, clientSecret: string, refresh: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refresh,
      grant_type: "refresh_token",
    }),
  });
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("توکن OAuth گرفته نشد");
  return payload.access_token;
}

export async function loadGa4(): Promise<Ga4Report> {
  const property = process.env.GA4_PROPERTY_ID?.trim();
  const creds = process.env.GA4_CREDENTIALS_JSON?.trim();
  if (!property || !creds) return DEMO_GA4;
  try {
    const token = await serviceAccountToken(creds, "https://www.googleapis.com/auth/analytics.readonly");
    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(property)}:runReport`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        dateRanges: [{ startDate: "30daysAgo", endDate: "today" }],
        dimensions: [{ name: "sessionSourceMedium" }],
        metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "conversions" }],
        limit: 12,
      }),
    });
    const payload = (await response.json()) as {
      rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
    };
    if (!response.ok || !payload.rows) throw new Error("گزارش GA4 خوانده نشد");
    const sources = payload.rows.map((row) => ({
      source: row.dimensionValues?.[0]?.value ?? "نامشخص",
      sessions: Number(row.metricValues?.[0]?.value ?? 0),
      conversions: Number(row.metricValues?.[2]?.value ?? 0),
    }));
    return {
      mode: "live",
      note: "گزارش ۳۰ روز اخیر از Google Analytics 4.",
      sessions: sources.reduce((sum, row) => sum + row.sessions, 0),
      users: payload.rows.reduce((sum, row) => sum + Number(row.metricValues?.[1]?.value ?? 0), 0),
      conversions: sources.reduce((sum, row) => sum + row.conversions, 0),
      sources,
    };
  } catch {
    return { ...DEMO_GA4, note: "اتصال GA4 برقرار نشد. داده نمونه نمایش داده می‌شود." };
  }
}

export async function loadAds(): Promise<AdsReport> {
  const developer = process.env.GOOGLE_ADS_DEVELOPER_TOKEN?.trim();
  const customer = process.env.GOOGLE_ADS_CUSTOMER_ID?.trim()?.replace(/-/g, "");
  const clientId = process.env.GOOGLE_ADS_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET?.trim();
  const refresh = process.env.GOOGLE_ADS_REFRESH_TOKEN?.trim();
  if (!developer || !customer || !clientId || !clientSecret || !refresh) return DEMO_ADS;
  try {
    const token = await refreshToken(clientId, clientSecret, refresh);
    const response = await fetch(`https://googleads.googleapis.com/v18/customers/${customer}/googleAds:search`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "developer-token": developer,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        query:
          "SELECT campaign.name, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date DURING LAST_30_DAYS",
      }),
    });
    const payload = (await response.json()) as {
      results?: { campaign?: { name?: string }; metrics?: { clicks?: string; costMicros?: string; conversions?: number } }[];
    };
    if (!response.ok || !payload.results) throw new Error("گزارش Ads خوانده نشد");
    return {
      mode: "live",
      note: "عملکرد ۳۰ روز اخیر از Google Ads.",
      campaigns: payload.results.map((row) => ({
        name: row.campaign?.name ?? "کمپین",
        clicks: Number(row.metrics?.clicks ?? 0),
        cost: Math.round(Number(row.metrics?.costMicros ?? 0) / 1_000_000),
        conversions: Number(row.metrics?.conversions ?? 0),
      })),
    };
  } catch {
    return { ...DEMO_ADS, note: "اتصال Google Ads برقرار نشد. برنامه نمونه نمایش داده می‌شود." };
  }
}
