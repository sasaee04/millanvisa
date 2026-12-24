import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const plans = await sql("select id, title, channels, services, output_text, is_sample, created_at from marketing_plans order by created_at desc limit 12");
    return json({ plans });
  });
}
