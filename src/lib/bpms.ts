import { sqlOne } from "./db";
import { listCatalog } from "./intake_public";

export async function bpmsStatus() {
  const baseUrl = process.env.OPERATON_BASE_URL?.trim() || (await sqlOne<{ operaton_base_url: string | null }>("select operaton_base_url from app_settings where id = 1"))?.operaton_base_url || "";
  const tokenSet = Boolean(process.env.OPERATON_TOKEN?.trim());
  const catalog = await listCatalog(false);
  return {
    mode: baseUrl && tokenSet ? "ready" : "demo",
    baseUrl: baseUrl || null,
    tokenConfigured: tokenSet,
    secrets: ["OPERATON_BASE_URL", "OPERATON_TOKEN"],
    note: baseUrl && tokenSet
      ? "نشانی و توکن تنظیم شده‌اند. اتصال واقعی موتور فرایند هنوز در حالت آماده‌سازی است و درخواست‌ها در میلان ویزا می‌مانند."
      : "حالت نمایشی: نگاشت خدمت به کلید فرایند ذخیره می‌شود و تماسی با BPMS ملاصدرا برقرار نمی‌شود.",
    mappings: catalog.map((item) => ({
      service: item.name,
      process_key: item.process_key,
      bpmn_process_key: item.bpmn_process_key,
    })),
  };
}
