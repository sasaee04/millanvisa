import { json } from "@/lib/auth";
import { revokeSession } from "@/lib/app_session";

export async function POST(request: Request) {
  const cookie = await revokeSession(request);
  const response = json({ ok: true });
  response.headers.append("set-cookie", cookie);
  return response;
}
