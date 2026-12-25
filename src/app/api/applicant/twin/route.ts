import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { buildTwin } from "@/lib/twin";
import { rateLimit } from "@/lib/gemini";

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const withAi = new URL(request.url).searchParams.get("ai") === "1";
  if (withAi && !rateLimit(`twin-ai:${account.id}`, 8, 10 * 60 * 1000)) {
    return json({ error: "تعداد درخواست هوش مصنوعی زیاد است. چند دقیقه بعد دوباره تلاش کنید." }, 429);
  }
  const twin = await buildTwin(account.lead_id!, { applicant: true, withAi });
  return json({
    account: { name: account.full_name, phone: account.phone, email: account.email, onboardingDone: account.onboarding_done },
    twin,
  });
}
