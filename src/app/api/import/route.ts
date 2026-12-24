import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { createLeadFromIntake, currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!canAny(role, ["crm", "intake"])) return json({ error: "دسترسی ورود سرنخ را ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { csv?: string } | null;
    const csv = String(body?.csv ?? "");
    const lines = csv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) return json({ error: "فایل CSV خالی است" }, 400);
    const created = [];
    for (const line of lines.slice(1, 201)) {
      const cols = line.split(",").map((cell) => cell.replace(/^"|"$/g, "").trim());
      const lead = await createLeadFromIntake({
        channel: "csv",
        full_name: cols[0],
        phone: cols[1],
        source: cols[2] || "form",
        utm_source: cols[3],
        utm_campaign: cols[4],
      });
      created.push(lead.code);
    }
    return json({ created });
  });
}
