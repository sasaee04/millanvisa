import { json, requireStaff } from "@/lib/auth";
import { geminiKeyPresent, currentModel, MISSING_KEY_MESSAGE } from "@/lib/gemini";
import { MODELS } from "@/lib/catalog";

export async function GET(request: Request) {
  const staff = await requireStaff(request);
  if (staff instanceof Response) return staff;
  const model = await currentModel();
  return json({
    staff: { name: staff.name, email: staff.email },
    gemini: {
      configured: geminiKeyPresent(),
      model,
      models: MODELS,
      missingMessage: geminiKeyPresent() ? null : MISSING_KEY_MESSAGE,
    },
  });
}
