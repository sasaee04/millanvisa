import { json, requireStaff } from "@/lib/auth";
import { geminiKeyPresent, currentModel, MISSING_KEY_MESSAGE } from "@/lib/gemini";
import { MODELS } from "@/lib/catalog";
import { staffAccess } from "@/lib/os";
import { roleLabel } from "@/lib/roles";
import { buildAccess } from "@/lib/access";
import { sqlOne } from "@/lib/db";

export async function GET(request: Request) {
  const staff = await requireStaff(request);
  if (staff instanceof Response) return staff;
  const model = await currentModel();
  const access = await staffAccess(staff);
  const effective = await buildAccess({
    staffId: access.staffId,
    staffName: access.staffName,
    orgUnitId: access.orgUnitId,
    realRole: access.realRole,
    role: access.role,
    owner: access.owner,
    preview: access.preview,
  });
  const custom = await sqlOne<{ label: string }>("select label from access_roles where id = $1", [access.role]).catch(() => null);
  return json({
    staff: {
      name: staff.name,
      email: staff.email,
      role: access.role,
      realRole: access.realRole,
      roleLabel: custom?.label ?? roleLabel(access.role),
      owner: access.owner,
      adminPanel: effective.adminPanel,
      menus: effective.menus,
      permissions: effective.permissions,
      dataScope: effective.dataScope,
    },
    gemini: {
      configured: geminiKeyPresent(),
      model,
      models: MODELS,
      missingMessage: geminiKeyPresent() ? null : MISSING_KEY_MESSAGE,
    },
  });
}
