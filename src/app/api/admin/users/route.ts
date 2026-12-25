import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { isOwnerStaff } from "@/lib/os";
import { writeAudit } from "@/lib/audit";

export async function GET(request: Request) {
  return withStaff(request, async () => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const users = await sql<{
      id: string;
      full_name: string;
      email: string | null;
      phone: string | null;
      role: string;
      active: boolean;
      is_sample: boolean;
      org_unit_id: string | null;
      last_login_at: string | null;
      last_activity_at: string | null;
      invited_at: string | null;
    }>(
      `select id, full_name, email, phone, role, active, is_sample, org_unit_id, last_login_at, last_activity_at, invited_at
       from staff_members order by is_sample, full_name`,
    );
    const assignments = await sql<{ staff_id: string; role_id: string }>("select staff_id, role_id from staff_role_assignments");
    const roles = await sql<{ id: string; label: string }>("select id, label from access_roles order by builtin desc, label");
    const units = await sql<{ id: string; name: string }>("select id, name from org_units order by name");
    const activity = await sql<{ actor: string; summary: string; created_at: string }>(
      "select actor, summary, created_at from audit_log order by created_at desc limit 40",
    );
    const out = [];
    for (const user of users) {
      out.push({
        ...user,
        owner: await isOwnerStaff(user.id),
        roles: assignments.filter((item) => item.staff_id === user.id).map((item) => item.role_id),
      });
    }
    return json({ users: out, roles, units, activity });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      full_name?: string;
      email?: string;
      phone?: string;
      roles?: string[];
      org_unit_id?: string | null;
      password?: string;
    } | null;
    const email = String(body?.email ?? "").trim().toLowerCase();
    const name = String(body?.full_name ?? "").trim();
    const password = String(body?.password ?? "");
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "نام و ایمیل معتبر لازم است" }, 400);
    if (password.length < 8) return json({ error: "رمز اولیه باید حداقل ۸ نویسه باشد" }, 400);
    const exists = await sqlOne<{ id: string }>("select id from staff_members where lower(email) = $1", [email]);
    if (exists) return json({ error: "این ایمیل قبلاً ثبت شده است" }, 409);
    const id = randomUUID();
    await sql(
      `insert into staff_members (id, full_name, email, phone, role, active, commission_rate, is_sample, org_unit_id, invited_at)
       values ($1,$2,$3,$4,'viewer',true,0,false,$5,now())`,
      [id, name.slice(0, 120), email, body?.phone?.slice(0, 40) || null, body?.org_unit_id || null],
    );
    await sql("insert into staff_role_assignments (staff_id, role_id) values ($1,'viewer') on conflict do nothing", [id]);
    const { ensureStaffAccount, setAccountPassword } = await import("@/lib/app_session");
    const account = await ensureStaffAccount({ id, full_name: name, email, phone: body?.phone?.slice(0, 40) || null });
    const saved = await setAccountPassword(account.id, password);
    if (!saved.ok) return json({ error: saved.error }, 400);
    await writeAudit({
      actor: staffActor(staff),
      action: "invite",
      entity: "staff_members",
      entityId: id,
      summary: `کاربر ${name} دعوت شد و تا تعیین نقش فقط مشاهده دارد`,
      after: { email, roles: ["viewer"] },
    });
    return json({ id }, 201);
  });
}

export async function PATCH(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      active?: boolean;
      roles?: string[];
      org_unit_id?: string | null;
      full_name?: string;
      phone?: string;
      password?: string;
    } | null;
    if (!body?.id) return json({ error: "شناسه لازم است" }, 400);
    const row = await sqlOne<{ id: string; role: string; is_sample: boolean }>("select id, role, is_sample from staff_members where id = $1", [body.id]);
    if (!row) return json({ error: "کاربر پیدا نشد" }, 404);
    const owner = await isOwnerStaff(body.id);
    if (owner && body.active === false) return json({ error: "مالک برنامه غیرفعال نمی‌شود" }, 400);
    if (owner && body.roles && !body.roles.includes("admin")) return json({ error: "نقش مالک برنامه همیشه مدیر سیستم است" }, 400);
    if (typeof body.active === "boolean" && !owner) {
      await sql("update staff_members set active = $1 where id = $2", [body.active, body.id]);
      await sql("update app_accounts set active = $1, updated_at = now() where staff_id = $2", [body.active, body.id]);
      if (!body.active) await sql("update app_sessions set revoked_at = now() where account_id in (select id from app_accounts where staff_id = $1) and revoked_at is null", [body.id]);
    }
    if (body.password) {
      const staffRow = await sqlOne<{ id: string; full_name: string | null; email: string | null; phone: string | null }>(
        "select id, full_name, email, phone from staff_members where id = $1",
        [body.id],
      );
      if (!staffRow) return json({ error: "کاربر پیدا نشد" }, 404);
      const { ensureStaffAccount, setAccountPassword } = await import("@/lib/app_session");
      const account = await ensureStaffAccount(staffRow);
      const saved = await setAccountPassword(account.id, body.password);
      if (!saved.ok) return json({ error: saved.error }, 400);
    }
    if (body.full_name) await sql("update staff_members set full_name = $1 where id = $2", [body.full_name.slice(0, 120), body.id]);
    if (body.phone !== undefined) await sql("update staff_members set phone = $1 where id = $2", [body.phone?.slice(0, 40) || null, body.id]);
    if (body.org_unit_id !== undefined) await sql("update staff_members set org_unit_id = $1 where id = $2", [body.org_unit_id, body.id]);
    if (body.roles) {
      const roles = owner ? ["admin"] : body.roles.filter(Boolean);
      if (!roles.length) return json({ error: "حداقل یک نقش لازم است" }, 400);
      for (const roleId of roles) {
        const known = await sqlOne<{ id: string }>("select id from access_roles where id = $1", [roleId]);
        if (!known) return json({ error: "نقش نامعتبر است" }, 400);
      }
      await sql("delete from staff_role_assignments where staff_id = $1", [body.id]);
      for (const roleId of roles) {
        await sql("insert into staff_role_assignments (staff_id, role_id) values ($1,$2)", [body.id, roleId]);
      }
      await sql("update staff_members set role = $1, preview_role = null where id = $2", [roles.includes("admin") ? "admin" : roles[0], body.id]);
      await writeAudit({
        actor: staffActor(staff),
        action: "role",
        entity: "staff_members",
        entityId: body.id,
        summary: "نقش‌های کاربر به‌روز شد",
        before: { role: row.role },
        after: { roles },
      });
    }
    return json({ ok: true });
  });
}
