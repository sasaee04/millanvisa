import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { ACTIONS, MODULES } from "@/lib/access_catalog";
import { logRoleChange, resetRoleGrants } from "@/lib/access";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const roles = await sql("select * from access_roles order by builtin desc, label");
    const permissions = await sql<{ role_id: string; module: string; action: string; allowed: boolean }>(
      "select role_id, module, action, allowed from role_permissions",
    );
    return json({ roles, permissions, modules: MODULES, actions: ACTIONS });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as { id?: string; label?: string; description?: string; data_scope?: string } | null;
    const id = String(body?.id ?? "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    const label = String(body?.label ?? "").trim();
    if (!/^[a-z][a-z0-9_]{1,40}$/.test(id) || !label) return json({ error: "شناسه لاتین و عنوان نقش لازم است" }, 400);
    const exists = await sqlOne<{ id: string }>("select id from access_roles where id = $1", [id]);
    if (exists) return json({ error: "این نقش از قبل هست" }, 409);
    const scope = body?.data_scope === "all" || body?.data_scope === "team" ? body.data_scope : "own";
    await sql(
      `insert into access_roles (id, label, description, builtin, locked, data_scope, updated_by)
       values ($1,$2,$3,false,false,$4,$5)`,
      [id, label.slice(0, 80), body?.description?.slice(0, 240) || null, scope, staffActor(staff)],
    );
    for (const module of MODULES) {
      for (const action of ACTIONS) {
        const allowed = module.id === "dashboard" || module.id === "privacy" ? action.id === "view" : false;
        await sql("insert into role_permissions (role_id, module, action, allowed) values ($1,$2,$3,$4)", [id, module.id, action.id, allowed]);
      }
    }
    await logRoleChange(staffActor(staff), `نقش ${label} ساخته شد`, null, { id, label, scope });
    return json({ id }, 201);
  });
}

export async function PUT(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      label?: string;
      description?: string;
      data_scope?: string;
      grants?: { module: string; action: string; allowed: boolean }[];
      reset?: boolean;
    } | null;
    if (!body?.id) return json({ error: "نقش لازم است" }, 400);
    const role = await sqlOne<{ id: string; label: string; locked: boolean; builtin: boolean; data_scope: string }>(
      "select id, label, locked, builtin, data_scope from access_roles where id = $1",
      [body.id],
    );
    if (!role) return json({ error: "نقش پیدا نشد" }, 404);
    if (role.locked) return json({ error: "نقش مدیر سیستم قابل تغییر نیست" }, 400);
    if (body.reset) {
      await resetRoleGrants(role.id);
      await logRoleChange(staffActor(staff), `دسترسی نقش ${role.label} به پیش‌فرض برگشت`, role, { reset: true });
      return json({ ok: true });
    }
    const scope = body.data_scope === "all" || body.data_scope === "team" || body.data_scope === "own" ? body.data_scope : role.data_scope;
    await sql(
      `update access_roles set label = coalesce($1, label), description = coalesce($2, description), data_scope = $3, updated_at = now(), updated_by = $4 where id = $5`,
      [body.label?.slice(0, 80) || null, body.description?.slice(0, 240) || null, scope, staffActor(staff), role.id],
    );
    if (body.grants) {
      for (const grant of body.grants) {
        if (!MODULES.some((item) => item.id === grant.module) || !ACTIONS.some((item) => item.id === grant.action)) continue;
        await sql(
          `insert into role_permissions (role_id, module, action, allowed) values ($1,$2,$3,$4)
           on conflict (role_id, module, action) do update set allowed = excluded.allowed`,
          [role.id, grant.module, grant.action, Boolean(grant.allowed)],
        );
      }
    }
    await logRoleChange(staffActor(staff), `دسترسی نقش ${role.label} ذخیره شد`, role, { scope, grants: body.grants?.length ?? 0 });
    return json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const role = await sqlOne<{ id: string; label: string; builtin: boolean; locked: boolean }>(
      "select id, label, builtin, locked from access_roles where id = $1",
      [id],
    );
    if (!role) return json({ error: "نقش پیدا نشد" }, 404);
    if (role.builtin || role.locked) return json({ error: "نقش داخلی حذف نمی‌شود" }, 400);
    const used = await sqlOne<{ n: number }>("select count(*)::int as n from staff_role_assignments where role_id = $1", [id]);
    if ((used?.n ?? 0) > 0) return json({ error: "این نقش به کاربر اختصاص دارد" }, 409);
    await sql("delete from access_roles where id = $1", [id]);
    await logRoleChange(staffActor(staff), `نقش ${role.label} حذف شد`, role, null);
    return json({ ok: true });
  });
}
