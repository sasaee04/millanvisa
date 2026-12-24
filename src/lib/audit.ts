import { randomUUID } from "node:crypto";
import { sql } from "./db";

export async function writeAudit(input: {
  actor: string;
  action: string;
  entity: string;
  entityId?: string | null;
  summary: string;
  before?: unknown;
  after?: unknown;
}) {
  await sql(
    `insert into audit_log (id, actor, action, entity, entity_id, summary, before_data, after_data)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      randomUUID(),
      input.actor.slice(0, 120),
      input.action.slice(0, 40),
      input.entity.slice(0, 80),
      input.entityId ?? null,
      input.summary.slice(0, 400),
      input.before ? JSON.stringify(input.before) : null,
      input.after ? JSON.stringify(input.after) : null,
    ],
  );
}

export async function listAudit(limit = 80) {
  return sql("select * from audit_log order by created_at desc limit $1", [limit]);
}
