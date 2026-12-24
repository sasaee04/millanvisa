import { randomUUID } from "node:crypto";
import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/os";

const TRIGGERS = new Set(["lead_created", "lead_silent", "missing_docs", "invoice_overdue", "stage_change"]);

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff.email);
    if (!can(role, "automation") && role !== "admin") return json({ error: "دسترسی اتوماسیون ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (body?.action === "toggle" && body.id) {
      await sql("update automation_rules set enabled = not enabled where id = $1", [String(body.id)]);
      return json({ ok: true });
    }
    const name = String(body?.name ?? "").trim();
    const trigger = String(body?.trigger_type ?? "");
    if (!name || !TRIGGERS.has(trigger)) return json({ error: "نام و محرک لازم است" }, 400);
    const id = randomUUID();
    await sql(
      "insert into automation_rules (id, name, enabled, trigger_type, conditions, actions, is_sample) values ($1,$2,true,$3,$4,$5,false)",
      [id, name.slice(0, 160), trigger, JSON.stringify(body?.conditions ?? {}), JSON.stringify(body?.actions ?? [])],
    );
    return json({ id }, 201);
  });
}
