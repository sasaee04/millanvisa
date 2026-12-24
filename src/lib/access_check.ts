import { allows, allowsArea } from "./access";
import { can as fallbackCan } from "./roles";

export function can(role: string, area: string) {
  const live = allowsArea(area);
  if (live !== null) return live;
  return fallbackCan(role, area);
}

export function canAny(role: string, areas: string[]) {
  return areas.some((area) => can(role, area));
}

export function canAction(module: string, action: "view" | "create" | "edit" | "delete" | "approve" | "export") {
  return allows(module, action);
}
