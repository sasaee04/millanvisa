import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { runAssistant } from "@/lib/assistant";
import { currentRole } from "@/lib/os";
import { canAny } from "@/lib/access_check";

export async function POST(request: Request) {
  return withStaff(
    request,
    async (staff) => {
      const role = await currentRole(staff);
      if (!canAny(role, ["crm", "finance", "finance_read", "marketing", "automation"])) {
        return json({ error: "دسترسی دستیار را ندارید" }, 403);
      }
      const body = (await request.json().catch(() => null)) as { messages?: { role: "user" | "model"; text: string }[] } | null;
      const messages = (body?.messages ?? []).slice(-12).map((m) => ({
        role: m.role === "model" ? "model" as const : "user" as const,
        text: String(m.text ?? "").slice(0, 4000),
      }));
      if (!messages.length) return json({ error: "پیامی نیست" }, 400);
      const result = await runAssistant(messages, role);
      if (!result.ok) return json({ error: result.error, missingKey: result.missingKey ?? false }, result.missingKey ? 503 : 502);
      return json(result);
    },
    { ai: true },
  );
}
