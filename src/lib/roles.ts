export const ROLES = [
  { id: "admin", label: "مدیر سیستم" },
  { id: "sales_manager", label: "مدیر فروش" },
  { id: "consultant", label: "مشاور" },
  { id: "accountant", label: "حسابدار" },
  { id: "marketing", label: "بازاریابی" },
  { id: "viewer", label: "فقط مشاهده" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

const ACCESS: Record<RoleId, string[]> = {
  admin: ["*"],
  sales_manager: ["crm", "finance_read", "automation", "reports", "intake", "booking", "inbox", "kb"],
  consultant: ["crm", "tasks", "booking", "inbox", "kb"],
  accountant: ["finance", "reports"],
  marketing: ["marketing", "intake", "reports", "inbox", "kb"],
  viewer: [],
};

export function can(role: string, area: string) {
  const list = ACCESS[role as RoleId];
  if (!list) return false;
  return list.includes("*") || list.includes(area);
}

export function canAny(role: string, areas: string[]) {
  return areas.some((area) => can(role, area));
}

export function roleLabel(role: string) {
  return ROLES.find((item) => item.id === role)?.label ?? role;
}
