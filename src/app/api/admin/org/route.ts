import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { writeAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const units = await sql(
      `select u.*, m.full_name as manager_name
       from org_units u left join staff_members m on m.id = u.manager_staff_id
       order by u.kind, u.name`,
    );
    const staff = await sql("select id, full_name, org_unit_id, role, is_sample from staff_members where active = true order by full_name");
    return json({ units, staff });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      kind?: string;
      parent_id?: string | null;
      manager_staff_id?: string | null;
      notes?: string;
    } | null;
    const name = String(body?.name ?? "").trim();
    if (!name) return json({ error: "نام واحد لازم است" }, 400);
    const kind = body?.kind === "branch" || body?.kind === "unit" ? body.kind : "team";
    const id = randomUUID();
    await sql(
      `insert into org_units (id, name, kind, parent_id, manager_staff_id, notes, is_sample)
       values ($1,$2,$3,$4,$5,$6,false)`,
      [id, name.slice(0, 120), kind, body?.parent_id || null, body?.manager_staff_id || null, body?.notes?.slice(0, 400) || null],
    );
    await writeAudit({ actor: staffActor(staff), action: "create", entity: "org_units", entityId: id, summary: `واحد ${name} ساخته شد` });
    return json({ id }, 201);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      name?: string;
      kind?: string;
      parent_id?: string | null;
      manager_staff_id?: string | null;
      notes?: string;
    } | null;
    if (!body?.id) return json({ error: "شناسه لازم است" }, 400);
    const row = await sqlOne<{ id: string }>("select id from org_units where id = $1", [body.id]);
    if (!row) return json({ error: "واحد پیدا نشد" }, 404);
    await sql(
      `update org_units set
         name = coalesce($1, name),
         kind = coalesce($2, kind),
         parent_id = $3,
         manager_staff_id = $4,
         notes = coalesce($5, notes)
       where id = $6`,
      [body.name?.slice(0, 120) || null, body.kind || null, body.parent_id ?? null, body.manager_staff_id ?? null, body.notes?.slice(0, 400) || null, body.id],
    );
    await writeAudit({ actor: staffActor(staff), action: "update", entity: "org_units", entityId: body.id, summary: "ساختار سازمانی به‌روز شد" });
    return json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const used = await sqlOne<{ n: number }>("select count(*)::int as n from staff_members where org_unit_id = $1", [id]);
    if ((used?.n ?? 0) > 0) return json({ error: "ابتدا افراد این واحد را جابه‌جا کنید" }, 409);
    await sql("delete from org_units where id = $1", [id]);
    await writeAudit({ actor: staffActor(staff), action: "delete", entity: "org_units", entityId: id, summary: "واحد سازمانی حذف شد" });
    return json({ ok: true });
  });
}
