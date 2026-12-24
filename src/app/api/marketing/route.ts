import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const { currentRole } = await import("@/lib/os");
    const { can } = await import("@/lib/roles");
    const role = await currentRole(staff.email);
    if (!can(role, "marketing") && role !== "admin") return json({ error: "دسترسی بازاریابی ندارید" }, 403);
    const plans = await sql("select id, title, channels, services, output_text, is_sample, created_at from marketing_plans order by created_at desc limit 12");
    return json({ plans });
  });
}
