import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { DEFAULT_STAGES, DEFAULT_TRANSITIONS, stagesToBpmn, type ProcessStage } from "@/lib/access_catalog";
import { writeAudit } from "@/lib/audit";

function parseJson<T>(value: T | string, fallback: T): T {
  if (typeof value === "string") {
    try { return JSON.parse(value) as T; } catch { return fallback; }
  }
  return value ?? fallback;
}

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const processes = await sql("select * from process_defs order by is_default desc, name");
    const catalog = await sql("select id, name, process_key, service, process_def_id from service_catalog order by name");
    const roles = await sql("select id, label from access_roles order by label");
    const forms = await sql("select form_key, title from form_defs order by title");
    if (!id) return json({ processes, catalog, roles, forms });
    const process = await sqlOne<{ id: string; draft_version: number; published_version: number | null }>(
      "select id, draft_version, published_version from process_defs where id = $1",
      [id],
    );
    if (!process) return json({ error: "فرایند پیدا نشد" }, 404);
    const versions = await sql("select id, version, status, note, created_by, created_at, published_at from process_versions where process_id = $1 order by version desc", [id]);
    const draft = await sqlOne<{ stages: unknown; transitions: unknown; bpmn_xml: string; version: number; status: string }>(
      "select stages, transitions, bpmn_xml, version, status from process_versions where process_id = $1 and version = $2",
      [id, process.draft_version],
    );
    return json({
      processes,
      catalog,
      roles,
      forms,
      process,
      versions,
      draft: draft
        ? {
            ...draft,
            stages: parseJson(draft.stages as ProcessStage[] | string, DEFAULT_STAGES),
            transitions: parseJson(draft.transitions as { from: string; to: string }[] | string, DEFAULT_TRANSITIONS),
          }
        : null,
    });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as { name?: string; process_key?: string; description?: string } | null;
    const name = String(body?.name ?? "").trim();
    const key = String(body?.process_key ?? "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (!name || !key) return json({ error: "نام و کلید فرایند لازم است" }, 400);
    const exists = await sqlOne<{ id: string }>("select id from process_defs where process_key = $1", [key]);
    if (exists) return json({ error: "این کلید فرایند تکراری است" }, 409);
    const id = randomUUID();
    const stages = DEFAULT_STAGES;
    await sql(
      `insert into process_defs (id, process_key, name, description, is_default, published_version, draft_version)
       values ($1,$2,$3,$4,false,null,1)`,
      [id, key, name.slice(0, 120), body?.description?.slice(0, 400) || null],
    );
    await sql(
      `insert into process_versions (id, process_id, version, status, stages, transitions, bpmn_xml, created_by)
       values ($1,$2,1,'draft',$3::jsonb,$4::jsonb,$5,$6)`,
      [randomUUID(), id, JSON.stringify(stages), JSON.stringify(DEFAULT_TRANSITIONS), stagesToBpmn(key, name, stages), staffActor(staff)],
    );
    await writeAudit({ actor: staffActor(staff), action: "create", entity: "process_defs", entityId: id, summary: `فرایند ${name} ساخته شد` });
    return json({ id }, 201);
  });
}

export async function PUT(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      stages?: ProcessStage[];
      transitions?: { from: string; to: string }[];
      bpmn_xml?: string;
      publish?: boolean;
      assign?: { catalog_id: string; process_id: string | null }[];
    } | null;
    if (body?.assign) {
      for (const item of body.assign) {
        await sql("update service_catalog set process_def_id = $1 where id = $2", [item.process_id, item.catalog_id]);
      }
      await writeAudit({ actor: staffActor(staff), action: "update", entity: "service_catalog", summary: "فرایند خدمات کاتالوگ تخصیص داده شد" });
      return json({ ok: true });
    }
    if (!body?.id) return json({ error: "فرایند لازم است" }, 400);
    const process = await sqlOne<{ id: string; process_key: string; name: string; draft_version: number; published_version: number | null }>(
      "select id, process_key, name, draft_version, published_version from process_defs where id = $1",
      [body.id],
    );
    if (!process) return json({ error: "فرایند پیدا نشد" }, 404);
    const current = await sqlOne<{ id: string; status: string; stages: unknown; transitions: unknown; bpmn_xml: string }>(
      "select id, status, stages, transitions, bpmn_xml from process_versions where process_id = $1 and version = $2",
      [process.id, process.draft_version],
    );
    const stages = body.stages ?? parseJson(current?.stages as ProcessStage[] | string, DEFAULT_STAGES);
    if (!stages.length) return json({ error: "حداقل یک مرحله لازم است" }, 400);
    const transitions = body.transitions ?? parseJson(current?.transitions as { from: string; to: string }[] | string, DEFAULT_TRANSITIONS);
    const xml = body.bpmn_xml || stagesToBpmn(process.process_key, process.name, stages);
    let version = process.draft_version;
    if (current?.status === "published") {
      version = (process.published_version ?? process.draft_version) + 1;
      await sql(
        `insert into process_versions (id, process_id, version, status, stages, transitions, bpmn_xml, created_by)
         values ($1,$2,$3,'draft',$4::jsonb,$5::jsonb,$6,$7)`,
        [randomUUID(), process.id, version, JSON.stringify(stages), JSON.stringify(transitions), xml, staffActor(staff)],
      );
      await sql("update process_defs set draft_version = $1, updated_at = now() where id = $2", [version, process.id]);
    } else if (current) {
      await sql(
        `update process_versions set stages = $1::jsonb, transitions = $2::jsonb, bpmn_xml = $3 where id = $4`,
        [JSON.stringify(stages), JSON.stringify(transitions), xml, current.id],
      );
    }
    if (body.publish) {
      await sql(
        `update process_versions set status = 'published', published_at = now() where process_id = $1 and version = $2`,
        [process.id, version],
      );
      await sql("update process_defs set published_version = $1, draft_version = $1, updated_at = now() where id = $2", [version, process.id]);
      await writeAudit({ actor: staffActor(staff), action: "publish", entity: "process_defs", entityId: process.id, summary: `فرایند ${process.name} نسخه ${version} منتشر شد` });
    } else {
      await writeAudit({ actor: staffActor(staff), action: "update", entity: "process_defs", entityId: process.id, summary: `پیش‌نویس فرایند ${process.name} ذخیره شد` });
    }
    return json({ ok: true, version });
  });
}
