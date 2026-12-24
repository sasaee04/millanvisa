import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { publishedStages } from "./access";
import { currentAccess } from "./access_context";

export async function openCartableForStage(input: {
  leadId: string;
  caseId?: string | null;
  stage: string;
  service?: string | null;
  title: string;
  sample?: boolean;
}) {
  const stages = await publishedStages(input.service);
  const stage = stages.find((item) => item.id === input.stage);
  if (!stage) return null;
  const existing = await sqlOne<{ id: string }>(
    `select id from cartable_tasks where lead_id = $1 and stage_id = $2 and status in ('open','returned') limit 1`,
    [input.leadId, input.stage],
  );
  if (existing) return existing.id;
  const assignee = await sqlOne<{ id: string }>(
    `select s.id from staff_members s
     join staff_role_assignments a on a.staff_id = s.id
     where s.active = true and s.is_sample = false and a.role_id = $1
     order by s.full_name limit 1`,
    [stage.role],
  );
  const id = randomUUID();
  const due = new Date(Date.now() + stage.slaHours * 3600000).toISOString();
  await sql(
    `insert into cartable_tasks (id, title, process_key, stage_id, lead_id, case_id, assignee_id, role_id, status, due_at, is_sample)
     values ($1,$2,'lead-to-customer',$3,$4,$5,$6,$7,'open',$8,$9)`,
    [id, input.title, input.stage, input.leadId, input.caseId ?? null, assignee?.id ?? null, stage.role, due, Boolean(input.sample)],
  );
  await sql(
    `insert into cartable_events (id, task_id, actor, action, note) values ($1,$2,'سامانه','created',$3)`,
    [randomUUID(), id, `ارجاع مرحله به نقش ${stage.role}`],
  );
  return id;
}

export async function listCartable(scope: "mine" | "all") {
  const access = currentAccess();
  if (access?.adminPanel && (scope === "all" || scope === "mine")) {
    return sql(
      `select t.*, l.full_name, l.is_sample as lead_sample
       from cartable_tasks t left join leads l on l.id = t.lead_id
       order by t.updated_at desc limit 200`,
    );
  }
  const roleIds = access?.roleIds ?? [];
  return sql(
    `select t.*, l.full_name, l.is_sample as lead_sample
     from cartable_tasks t left join leads l on l.id = t.lead_id
     where t.assignee_id = $1 or t.role_id = any($2::text[])
     order by t.updated_at desc limit 200`,
    [access?.staffId ?? null, roleIds],
  );
}

export async function actOnTask(input: {
  id: string;
  action: "approve" | "refer" | "return" | "comment";
  note?: string;
  assigneeId?: string | null;
  actor: string;
}) {
  const task = await sqlOne<{ id: string; status: string; assignee_id: string | null; lead_id: string | null }>(
    "select id, status, assignee_id, lead_id from cartable_tasks where id = $1",
    [input.id],
  );
  if (!task) return { ok: false as const, error: "کار پیدا نشد" };
  const access = currentAccess();
  const mine = task.assignee_id && task.assignee_id === access?.staffId;
  if (!access?.adminPanel && !mine && !(access?.permissions.cartable ?? []).includes("edit")) {
    return { ok: false as const, error: "این کار در کارتابل شما نیست" };
  }
  if (input.action === "approve" && !(access?.adminPanel || (access?.permissions.cartable ?? []).includes("approve") || (access?.permissions.approvals ?? []).includes("approve"))) {
    return { ok: false as const, error: "دسترسی تأیید کارتابل را ندارید" };
  }
  let status = task.status;
  let assignee = task.assignee_id;
  if (input.action === "approve") status = "done";
  if (input.action === "return") status = "returned";
  if (input.action === "refer") {
    if (!input.assigneeId) return { ok: false as const, error: "گیرنده ارجاع لازم است" };
    assignee = input.assigneeId;
    status = "open";
  }
  await sql(
    `update cartable_tasks set status = $1, assignee_id = $2, comment = coalesce($3, comment), updated_at = now() where id = $4`,
    [status, assignee, input.note ?? null, task.id],
  );
  await sql(
    `insert into cartable_events (id, task_id, actor, action, note, from_assignee, to_assignee)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [randomUUID(), task.id, input.actor, input.action, input.note ?? null, task.assignee_id, assignee],
  );
  return { ok: true as const, status };
}
