import { json, requireStaff } from "@/lib/auth";
import { geminiKeyPresent, currentModel, MISSING_KEY_MESSAGE } from "@/lib/gemini";
import { MODELS } from "@/lib/catalog";
import { staffAccess } from "@/lib/os";
import { roleLabel } from "@/lib/roles";

export async function GET(request: Request) {
  const staff = await requireStaff(request);
  if (staff instanceof Response) return staff;
  const model = await currentModel();
  const access = await staffAccess(staff);
  return json({
    staff: {
      name: staff.name,
      email: staff.email,
      role: access.role,
      realRole: access.realRole,
      roleLabel: roleLabel(access.role),
      owner: access.owner,
    },
    gemini: {
      configured: geminiKeyPresent(),
      model,
      models: MODELS,
      missingMessage: geminiKeyPresent() ? null : MISSING_KEY_MESSAGE,
    },
  });
}
