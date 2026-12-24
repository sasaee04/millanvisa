import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { buildAccess, ensureAdminSeed, permissionsForRoles } from "./access";
import { runWithAccess } from "./access_context";
import { can, canAction } from "./access_check";

test("restricted custom role cannot view leads or open admin modules", async () => {
  await ensureAdminSeed();
  const roleId = `limited_${randomUUID().slice(0, 8)}`;
  await sql(
    `insert into access_roles (id, label, description, builtin, locked, data_scope) values ($1,'نقش محدود آزمون','فقط گزارش',false,false,'own')`,
    [roleId],
  );
  await sql(`insert into role_permissions (role_id, module, action, allowed) values ($1,'dashboard','view',true), ($1,'reports','view',true)`, [roleId]);
  const staffId = randomUUID();
  await sql(
    `insert into staff_members (id, full_name, email, role, active, commission_rate, is_sample) values ($1,'کاربر محدود آزمون',$2,$3,true,0,false)`,
    [staffId, `${roleId}@example.com`, roleId],
  );
  await sql(`insert into staff_role_assignments (staff_id, role_id) values ($1,$2)`, [staffId, roleId]);

  const access = await buildAccess({
    staffId,
    staffName: "کاربر محدود آزمون",
    orgUnitId: null,
    realRole: roleId,
    role: roleId,
    owner: false,
    preview: false,
    method: "GET",
  });
  assert.equal(access.adminPanel, false);
  assert.equal(access.menus.includes("/admin/users"), false);
  assert.equal(access.menus.includes("/leads"), false);
  assert.equal(access.menus.includes("/reports"), true);

  runWithAccess(access, () => {
    assert.equal(can(roleId, "crm"), false);
    assert.equal(can(roleId, "reports"), true);
    assert.equal(canAction("admin_users", "view"), false);
    assert.equal(canAction("leads", "view"), false);
  });

  const owner = await buildAccess({
    staffId: null,
    staffName: "مالک",
    orgUnitId: null,
    realRole: "admin",
    role: "admin",
    owner: true,
    preview: false,
    method: "GET",
  });
  assert.equal(owner.adminPanel, true);
  runWithAccess(owner, () => {
    assert.equal(can("admin", "crm"), true);
    assert.equal(canAction("admin_roles", "edit"), true);
  });

  const grants = await permissionsForRoles(["admin"]);
  assert.equal(grants.permissions.admin_users.includes("delete"), true);

  await sql("delete from staff_role_assignments where staff_id = $1", [staffId]);
  await sql("delete from staff_members where id = $1", [staffId]);
  await sql("delete from access_roles where id = $1", [roleId]);
});

test("cleanup leftover permission fixtures", async () => {
  await sql("delete from staff_members where email like 'limited_%@example.com'");
  await sql("delete from access_roles where id like 'limited_%'");
});
