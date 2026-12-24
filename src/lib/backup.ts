import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { writeAudit } from "./audit";

const TABLES = [
  "app_settings",
  "staff_members",
  "companies",
  "contacts",
  "leads",
  "cases",
  "documents",
  "checklist_items",
  "activities",
  "ai_outputs",
  "marketing_plans",
  "stage_history",
  "tasks",
  "saved_filters",
  "price_items",
  "quotes",
  "quote_lines",
  "contracts",
  "invoices",
  "invoice_lines",
  "installments",
  "payments",
  "automation_rules",
  "automation_logs",
  "outbox",
  "campaigns",
  "content_posts",
  "portal_links",
  "intake_log",
  "opt_outs",
  "consultant_slots",
  "appointments",
  "payment_intents",
  "inbox_messages",
  "kb_articles",
  "audit_log",
  "org_units",
  "access_roles",
  "role_permissions",
  "staff_role_assignments",
  "process_defs",
  "process_versions",
  "form_defs",
  "form_versions",
  "cartable_tasks",
  "cartable_events",
  "service_cards",
  "document_archive",
  "legal_dues",
];

function encodeRow(row: Record<string, unknown>) {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Uint8Array || Buffer.isBuffer(value)) next[key] = { __bytes: Buffer.from(value).toString("base64") };
    else next[key] = value;
  }
  return next;
}

export async function exportBackup() {
  const tables: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    const rows = await sql<Record<string, unknown>>(`select * from ${table}`);
    tables[table] = rows.map(encodeRow);
  }
  return { exportedAt: new Date().toISOString(), tables };
}

export async function saveScheduledBackup() {
  const payload = await exportBackup();
  await sql("insert into backups (id, kind, payload) values ($1,'daily',$2)", [randomUUID(), JSON.stringify(payload)]);
  await sql("update app_settings set last_backup_at = now() where id = 1");
  return payload;
}

export async function maybeDailyBackup() {
  const row = await sql<{ last_backup_at: string | null }>("select last_backup_at from app_settings where id = 1");
  const last = row[0]?.last_backup_at ? new Date(row[0].last_backup_at).getTime() : 0;
  if (Date.now() - last < 20 * 60 * 60 * 1000) return false;
  await saveScheduledBackup();
  return true;
}

export async function restoreBackup(payload: { tables?: Record<string, Record<string, unknown>[]> }, actor: string) {
  const tables = payload.tables ?? {};
  for (const table of TABLES) {
    const rows = tables[table];
    if (!rows?.length) continue;
    for (const row of rows) {
      const keys = Object.keys(row).filter((key) => /^[a-z_]+$/.test(key));
      if (!keys.includes("id")) continue;
      const values = keys.map((key) => {
        const value = row[key];
        if (value && typeof value === "object" && "__bytes" in (value as { __bytes?: string })) {
          return Buffer.from(String((value as { __bytes: string }).__bytes), "base64");
        }
        return value;
      });
      const placeholders = keys.map((_, index) => `$${index + 1}`);
      const updates = keys.filter((key) => key !== "id").map((key) => `${key} = excluded.${key}`);
      await sql(
        `insert into ${table} (${keys.join(",")}) values (${placeholders.join(",")})
         on conflict (id) do update set ${updates.join(", ") || "id = excluded.id"}`,
        values,
      );
    }
  }
  await writeAudit({ actor, action: "restore", entity: "backup", summary: "بازیابی از فایل JSON انجام شد" });
}
