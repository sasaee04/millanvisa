import { json } from "@/lib/auth";
import { homeFor, sessionAccount } from "@/lib/app_session";

export async function GET(request: Request) {
  const account = await sessionAccount(request);
  if (!account) return json({ signedIn: false }, 401);
  return json({
    signedIn: true,
    kind: account.kind,
    name: account.full_name,
    home: homeFor(account.kind),
    onboardingDone: account.onboarding_done,
  });
}
