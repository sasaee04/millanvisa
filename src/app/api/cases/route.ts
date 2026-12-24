import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { listCases } from "@/lib/queries";

export async function GET(request: Request) {
  return withStaff(request, async () => json({ cases: await listCases() }));
}
