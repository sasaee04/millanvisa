export const ACTIONS = [
  { id: "view", label: "مشاهده" },
  { id: "create", label: "ایجاد" },
  { id: "edit", label: "ویرایش" },
  { id: "delete", label: "حذف" },
  { id: "approve", label: "تأیید" },
  { id: "export", label: "خروجی" },
] as const;

export type ActionId = (typeof ACTIONS)[number]["id"];

export const MODULES = [
  { id: "dashboard", label: "خانه", href: "/crm", group: "" },
  { id: "contacts", label: "مخاطبان", href: "/contacts", group: "CRM" },
  { id: "leads", label: "سرنخ‌ها", href: "/leads", group: "CRM" },
  { id: "pipeline", label: "قیف فروش", href: "/pipeline", group: "CRM" },
  { id: "cases", label: "پرونده‌ها", href: "/cases", group: "CRM" },
  { id: "tasks", label: "وظایف", href: "/tasks", group: "CRM" },
  { id: "processes", label: "فرایندها", href: "/processes", group: "فرایندها" },
  { id: "approvals", label: "صف تأیید", href: "/approvals", group: "فرایندها" },
  { id: "catalog", label: "کاتالوگ خدمات", href: "/catalog", group: "فرایندها" },
  { id: "automation", label: "اتوماسیون", href: "/automation", group: "فرایندها" },
  { id: "booking", label: "رزرو مشاوره", href: "/booking", group: "فرایندها" },
  { id: "portals", label: "پرتال", href: "/portals", group: "فرایندها" },
  { id: "inbox", label: "صندوق پیام", href: "/inbox", group: "" },
  { id: "documents", label: "مدارک", href: "/documents", group: "" },
  { id: "finance", label: "مالی", href: "/finance", group: "" },
  { id: "kb", label: "دانش ویزا", href: "/kb", group: "" },
  { id: "reports", label: "گزارش‌ها", href: "/reports", group: "" },
  { id: "audit", label: "تغییرات", href: "/audit", group: "" },
  { id: "intake", label: "جذب سرنخ", href: "/intake", group: "" },
  { id: "marketing", label: "بازاریابی", href: "/marketing", group: "" },
  { id: "seo", label: "سئو", href: "/seo", group: "" },
  { id: "privacy", label: "حریم خصوصی", href: "/privacy", group: "" },
  { id: "settings", label: "تنظیمات", href: "/settings", group: "" },
  { id: "cartable", label: "کارتابل", href: "/cartable", group: "فرایندها" },
  { id: "admin_users", label: "کاربران", href: "/admin/users", group: "پنل مدیریت" },
  { id: "admin_roles", label: "نقش‌ها و دسترسی‌ها", href: "/admin/roles", group: "پنل مدیریت" },
  { id: "admin_org", label: "ساختار سازمانی", href: "/admin/org", group: "پنل مدیریت" },
  { id: "admin_processes", label: "تعریف فرایند", href: "/admin/processes", group: "پنل مدیریت" },
  { id: "admin_forms", label: "فرم‌ساز", href: "/admin/forms", group: "پنل مدیریت" },
  { id: "admin_cartable", label: "کارتابل مدیریت", href: "/admin/cartable", group: "پنل مدیریت" },
  { id: "admin_cards", label: "شناسنامه و مستندات", href: "/admin/cards", group: "پنل مدیریت" },
  { id: "admin_contracts", label: "قراردادها و سررسیدها", href: "/admin/contracts", group: "پنل مدیریت" },
  { id: "admin_reports", label: "گزارش‌ساز", href: "/admin/reports", group: "پنل مدیریت" },
  { id: "admin_settings", label: "تنظیمات سامانه", href: "/admin/settings", group: "پنل مدیریت" },
  { id: "assistant", label: "دستیار", href: "/assistant", group: "خدمات تازه" },
  { id: "notifications", label: "اعلان‌ها", href: "/notifications", group: "خدمات تازه" },
  { id: "tickets", label: "تیکت‌ها", href: "/tickets", group: "خدمات تازه" },
  { id: "blog", label: "وبلاگ", href: "/blog", group: "خدمات تازه" },
  { id: "testimonials", label: "نظرات", href: "/testimonials", group: "خدمات تازه" },
  { id: "contact", label: "تماس", href: "/contact", group: "خدمات تازه" },
  { id: "pricing", label: "هزینه‌ها", href: "/pricing", group: "خدمات تازه" },
  { id: "referral", label: "معرفی", href: "/referral", group: "خدمات تازه" },
  { id: "countries", label: "کشورها", href: "/countries", group: "خدمات تازه" },
  { id: "assessment", label: "ارزیابی", href: "/assessment", group: "خدمات تازه" },
  { id: "resume", label: "رزومه", href: "/resume", group: "خدمات تازه" },
  { id: "currency", label: "ماشین‌حساب ارز", href: "/currency", group: "خدمات تازه" },
  { id: "partner", label: "همکاران", href: "/partner", group: "خدمات تازه" },
  { id: "feedback", label: "نظرسنجی", href: "/feedback", group: "خدمات تازه" },
  { id: "interview_sim", label: "تمرین مصاحبه", href: "/interview-sim", group: "خدمات تازه" },
  { id: "forum", label: "انجمن", href: "/forum", group: "خدمات تازه" },
  { id: "translation", label: "ترجمه", href: "/translation", group: "خدمات تازه" },
  { id: "remittance", label: "حواله", href: "/remittance", group: "خدمات تازه" },
  { id: "embassy_tracker", label: "پیگیری سفارت", href: "/embassy-tracker", group: "خدمات تازه" },
  { id: "travel_planner", label: "برنامه سفر", href: "/travel-planner", group: "خدمات تازه" },
  { id: "digital_twin", label: "دوقلوی دیجیتال", href: "/digital-twin", group: "خدمات تازه" },
  { id: "biometric_buddy", label: "بیومتریک و همراه", href: "/biometric-buddy", group: "خدمات تازه" },
  { id: "faq", label: "پرسش‌های عمومی", href: "/faq", group: "خدمات تازه" },
] as const;

export type ModuleId = (typeof MODULES)[number]["id"];

export const AREA_MODULES: Record<string, ModuleId[]> = {
  crm: ["leads", "contacts", "pipeline", "cases", "documents", "catalog"],
  tasks: ["tasks", "cartable"],
  finance: ["finance", "admin_contracts"],
  finance_read: ["finance"],
  automation: ["automation", "approvals"],
  reports: ["reports", "admin_reports"],
  intake: ["intake"],
  booking: ["booking"],
  inbox: ["inbox"],
  kb: ["kb"],
  marketing: ["marketing", "seo"],
};

export const BUILTIN_ROLES = [
  { id: "admin", label: "مدیر سیستم", description: "دسترسی کامل سامانه. این نقش قفل است.", scope: "all" as const, locked: true },
  { id: "sales_manager", label: "مدیر فروش", description: "فروش، تأیید و گزارش تیم", scope: "all" as const, locked: false },
  { id: "consultant", label: "مشاور", description: "پیگیری سرنخ و پرونده‌های خودش", scope: "own" as const, locked: false },
  { id: "accountant", label: "حسابدار", description: "مالی، قرارداد و سررسید", scope: "all" as const, locked: false },
  { id: "marketing", label: "بازاریابی", description: "جذب، محتوا و گزارش بازاریابی", scope: "team" as const, locked: false },
  { id: "viewer", label: "فقط مشاهده", description: "ورود پیش‌فرض کاربر دعوت‌شده", scope: "own" as const, locked: false },
];

const ALL_ACTIONS: ActionId[] = ["view", "create", "edit", "delete", "approve", "export"];
const VIEW: ActionId[] = ["view"];
const WORK: ActionId[] = ["view", "create", "edit"];
const WORK_APPROVE: ActionId[] = ["view", "create", "edit", "approve"];
const READ_EXPORT: ActionId[] = ["view", "export"];

function grant(modules: ModuleId[], actions: ActionId[]) {
  const out: Record<string, ActionId[]> = {};
  for (const module of modules) out[module] = actions;
  return out;
}

const CRM_MODULES: ModuleId[] = ["dashboard", "contacts", "leads", "pipeline", "cases", "tasks", "processes", "approvals", "catalog", "booking", "portals", "inbox", "documents", "kb", "cartable"];

export const DEFAULT_GRANTS: Record<string, Record<string, ActionId[]>> = {
  admin: Object.fromEntries(MODULES.map((item) => [item.id, ALL_ACTIONS])),
  sales_manager: {
    ...grant(CRM_MODULES, WORK_APPROVE),
    finance: READ_EXPORT,
    reports: READ_EXPORT,
    audit: VIEW,
    automation: WORK,
    intake: WORK,
    settings: VIEW,
    admin_reports: READ_EXPORT,
    admin_contracts: READ_EXPORT,
    assistant: WORK,
    notifications: WORK,
    tickets: WORK_APPROVE,
    blog: WORK,
    testimonials: WORK,
    contact: WORK,
    pricing: VIEW,
    referral: WORK,
    countries: VIEW,
    assessment: VIEW,
    resume: WORK,
    currency: WORK,
    partner: VIEW,
    feedback: VIEW,
    interview_sim: WORK,
    forum: WORK,
    translation: WORK,
    remittance: VIEW,
    embassy_tracker: VIEW,
    travel_planner: WORK,
    digital_twin: WORK,
    biometric_buddy: VIEW,
    faq: VIEW,
  },
  consultant: {
    ...grant(["dashboard", "contacts", "leads", "pipeline", "cases", "tasks", "processes", "approvals", "catalog", "booking", "portals", "inbox", "documents", "kb", "cartable"], WORK),
    privacy: VIEW,
    assistant: WORK,
    notifications: VIEW,
    tickets: WORK,
    assessment: VIEW,
    resume: WORK,
    currency: VIEW,
    interview_sim: WORK,
    translation: WORK,
    travel_planner: WORK,
    digital_twin: VIEW,
    embassy_tracker: VIEW,
    faq: VIEW,
    countries: VIEW,
  },
  accountant: {
    dashboard: VIEW,
    finance: ALL_ACTIONS,
    reports: READ_EXPORT,
    admin_contracts: ["view", "edit", "export"],
    privacy: VIEW,
    settings: VIEW,
    tasks: VIEW,
    currency: WORK,
    pricing: VIEW,
    notifications: VIEW,
  },
  marketing: {
    dashboard: VIEW,
    inbox: WORK,
    intake: WORK,
    marketing: ALL_ACTIONS,
    seo: WORK,
    kb: WORK,
    reports: READ_EXPORT,
    privacy: VIEW,
    settings: VIEW,
    blog: ALL_ACTIONS,
    testimonials: WORK,
    contact: VIEW,
    pricing: VIEW,
    countries: VIEW,
    faq: VIEW,
    feedback: VIEW,
    notifications: VIEW,
    forum: WORK,
  },
  viewer: {
    dashboard: VIEW,
    privacy: VIEW,
    notifications: VIEW,
    faq: VIEW,
  },
};

export type ProcessStage = {
  id: string;
  label: string;
  hint: string;
  role: string;
  slaHours: number;
  docs: string[];
  formKey: string | null;
  approval: boolean;
  automation: string;
  href: string;
};

export const DEFAULT_STAGES: ProcessStage[] = [
  { id: "new", label: "جدید", hint: "ثبت اولیه", role: "consultant", slaHours: 4, docs: [], formKey: "apply-intake", approval: false, automation: "", href: "/leads" },
  { id: "scored", label: "امتیازدهی", hint: "داغ / گرم / سرد", role: "consultant", slaHours: 8, docs: [], formKey: null, approval: false, automation: "", href: "/pipeline" },
  { id: "qualified", label: "واجد شرایط", hint: "پیش‌ارزیابی", role: "sales_manager", slaHours: 24, docs: [], formKey: null, approval: true, automation: "", href: "/pipeline" },
  { id: "consultation", label: "مشاوره", hint: "جلسه رایگان", role: "consultant", slaHours: 48, docs: [], formKey: "consultation", approval: false, automation: "", href: "/booking" },
  { id: "proposal", label: "پیشنهاد", hint: "پیشنهاد همکاری", role: "sales_manager", slaHours: 72, docs: [], formKey: null, approval: true, automation: "", href: "/finance" },
  { id: "contract", label: "قرارداد", hint: "امضا و پرداخت", role: "sales_manager", slaHours: 72, docs: ["قرارداد"], formKey: null, approval: true, automation: "", href: "/finance" },
  { id: "documents", label: "مدارک", hint: "جمع‌آوری و بررسی", role: "consultant", slaHours: 168, docs: ["پاسپورت", "عکس", "گردش حساب"], formKey: "documents-check", approval: false, automation: "", href: "/documents" },
  { id: "embassy", label: "سفارت", hint: "وقت و پیگیری", role: "consultant", slaHours: 336, docs: [], formKey: null, approval: false, automation: "", href: "/cases" },
  { id: "approved", label: "تأیید", hint: "ویزا یا اقامت", role: "sales_manager", slaHours: 24, docs: [], formKey: null, approval: true, automation: "", href: "/cases" },
  { id: "lost", label: "از دست رفته", hint: "انصراف یا رد", role: "sales_manager", slaHours: 24, docs: [], formKey: null, approval: false, automation: "", href: "/pipeline" },
];

export const DEFAULT_TRANSITIONS = [
  { from: "new", to: "scored" },
  { from: "scored", to: "qualified" },
  { from: "qualified", to: "consultation" },
  { from: "consultation", to: "proposal" },
  { from: "proposal", to: "contract" },
  { from: "contract", to: "documents" },
  { from: "documents", to: "embassy" },
  { from: "embassy", to: "approved" },
  { from: "new", to: "lost" },
  { from: "scored", to: "lost" },
  { from: "qualified", to: "lost" },
  { from: "consultation", to: "lost" },
  { from: "proposal", to: "lost" },
  { from: "documents", to: "lost" },
  { from: "embassy", to: "lost" },
];

export function stagesToBpmn(processKey: string, name: string, stages: ProcessStage[]) {
  const flows = stages
    .slice(0, -1)
    .map((stage, index) => {
      const next = stages[index + 1];
      return `    <bpmn:sequenceFlow id="flow_${stage.id}_${next.id}" sourceRef="${stage.id}" targetRef="${next.id}" />`;
    })
    .join("\n");
  const first = stages[0]?.id ?? "new";
  const last = stages[stages.length - 1]?.id ?? "lost";
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="Definitions_${escapeXml(processKey)}" targetNamespace="https://milan-visa.local/bpmn">
  <bpmn:process id="${escapeXml(processKey)}" name="${escapeXml(name)}" isExecutable="false">
    <bpmn:startEvent id="start" name="شروع" />
    <bpmn:sequenceFlow id="flow_start" sourceRef="start" targetRef="${first}" />
${stages.map((stage) => `    <bpmn:userTask id="${stage.id}" name="${escapeXml(stage.label)}" />`).join("\n")}
${flows}
    <bpmn:sequenceFlow id="flow_end" sourceRef="${last}" targetRef="end" />
    <bpmn:endEvent id="end" name="پایان" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_${escapeXml(processKey)}">
    <bpmndi:BPMNPlane id="Plane_${escapeXml(processKey)}" bpmnElement="${escapeXml(processKey)}">
      <bpmndi:BPMNShape id="start_di" bpmnElement="start"><dc:Bounds x="80" y="135" width="36" height="36" /></bpmndi:BPMNShape>
${stages.map((stage, index) => `      <bpmndi:BPMNShape id="${stage.id}_di" bpmnElement="${stage.id}"><dc:Bounds x="${180 + index * 160}" y="120" width="120" height="80" /></bpmndi:BPMNShape>`).join("\n")}
      <bpmndi:BPMNShape id="end_di" bpmnElement="end"><dc:Bounds x="${180 + stages.length * 160}" y="135" width="36" height="36" /></bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function methodAction(method: string): ActionId {
  if (method === "POST") return "create";
  if (method === "PATCH" || method === "PUT") return "edit";
  if (method === "DELETE") return "delete";
  return "view";
}

export function menusFor(permissions: Record<string, string[]>, adminPanel: boolean) {
  const hrefs = MODULES.filter((item) => {
    if (item.group === "پنل مدیریت") return adminPanel && (permissions[item.id] ?? []).includes("view");
    if (item.id === "tasks") return (permissions.tasks ?? []).includes("view") || (permissions.leads ?? []).includes("view");
    return (permissions[item.id] ?? []).includes("view");
  }).map((item) => item.href as string);
  if ((permissions.tasks ?? []).includes("view") || (permissions.leads ?? []).includes("view")) hrefs.push("/today");
  if ((permissions.dashboard ?? []).includes("view")) hrefs.push("/tools");
  return hrefs;
}
