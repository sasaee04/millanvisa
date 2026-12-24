export const ROLES = [
  { id: "admin", label: "مدیر سیستم" },
  { id: "sales_manager", label: "مدیر فروش" },
  { id: "consultant", label: "مشاور" },
  { id: "accountant", label: "حسابدار" },
  { id: "marketing", label: "بازاریابی" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

const ACCESS: Record<RoleId, string[]> = {
  admin: ["*"],
  sales_manager: ["crm", "finance_read", "automation", "reports", "intake"],
  consultant: ["crm", "tasks"],
  accountant: ["finance", "reports"],
  marketing: ["marketing", "intake", "reports"],
};

export function can(role: string, area: string) {
  const list = ACCESS[(role as RoleId) in ACCESS ? (role as RoleId) : "consultant"];
  return list.includes("*") || list.includes(area);
}

export function canAny(role: string, areas: string[]) {
  return areas.some((area) => can(role, area));
}

export function roleLabel(role: string) {
  return ROLES.find((item) => item.id === role)?.label ?? role;
}
