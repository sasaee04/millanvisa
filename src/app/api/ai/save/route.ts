import { isUuid, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    const body = (await request.json().catch(() => null)) as {
      skill?: string;
      text?: string;
      leadId?: string;
      caseId?: string;
      title?: string;
    } | null;
    const text = String(body?.text ?? "").trim();
    if (!text) return json({ error: "متنی برای ذخیره نیست" }, 400);
    const marketingSkill = body?.skill === "marketing-content-calendar" || body?.skill === "lead-finding";
    if (marketingSkill && !can(role, "marketing")) return json({ error: "دسترسی بازاریابی ندارید" }, 403);
    if (!marketingSkill && !can(role, "crm")) return json({ error: "دسترسی CRM را ندارید" }, 403);
    if (marketingSkill) {
      await sql(
        "insert into marketing_plans (id, title, channels, services, output_text, is_sample) values ($1,$2,$3,$4,$5,false)",
        [crypto.randomUUID(), String(body.title ?? "پیش‌نویس بازاریابی").slice(0, 160), null, null, text.slice(0, 20000)],
      );
    }
    if (body?.caseId && isUuid(body.caseId) && body.skill === "document-review") {
      await sql("update documents set review_text = $1, review_status = 'reviewed' where case_id = $2", [
        text.slice(0, 20000),
        body.caseId,
      ]);
    }
    return json({ ok: true });
  });
}
