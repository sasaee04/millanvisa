import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "./password";
import {
  SESSION_COOKIE,
  createSession,
  homeFor,
  loginWithPassword,
  registerApplicant,
  revokeSession,
  sessionAccount,
  setAccountPassword,
} from "./app_session";
import { requireStaff } from "./auth";
import { sql, sqlOne } from "./db";

function requestWithCookie(cookie: string) {
  return new Request("http://localhost/api/me", { headers: { cookie } });
}

test("password hash uses a per-user salt and verifies", async () => {
  const first = await hashPassword("correct-horse");
  const second = await hashPassword("correct-horse");
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
  assert.equal(await verifyPassword("correct-horse", first.salt, first.hash), true);
  assert.equal(await verifyPassword("wrong-password", first.salt, first.hash), false);
});

test("applicant register, login, session, role home, and logout", async () => {
  const phone = `0912${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const request = new Request("http://localhost/api/auth/register");
  const registered = await registerApplicant(
    { fullName: "متقاضی آزمون", phone, password: "applicant-pass" },
    request,
  );
  assert.equal(registered.ok, true);
  if (!registered.ok) return;
  assert.equal(registered.home, "/me");
  assert.equal(homeFor("applicant"), "/me");
  assert.equal(homeFor("staff"), "/crm");

  const failed = await loginWithPassword(phone, "bad-password", request);
  assert.equal(failed.ok, false);
  if (!failed.ok) assert.equal(failed.error, "نام کاربری یا رمز عبور نادرست است");

  const logged = await loginWithPassword(phone, "applicant-pass", request);
  assert.equal(logged.ok, true);
  if (!logged.ok) return;
  const session = await sessionAccount(requestWithCookie(`${SESSION_COOKIE}=${logged.cookie.split(";")[0]?.split("=")[1]}`));
  assert.equal(session?.kind, "applicant");

  const staffDenied = await requireStaff(requestWithCookie(`${SESSION_COOKIE}=${logged.cookie.split(";")[0]?.split("=")[1]}`));
  assert.equal(staffDenied instanceof Response, true);
  if (staffDenied instanceof Response) assert.equal(staffDenied.status, 403);

  await revokeSession(requestWithCookie(`${SESSION_COOKIE}=${logged.cookie.split(";")[0]?.split("=")[1]}`));
  const after = await sessionAccount(requestWithCookie(`${SESSION_COOKIE}=${logged.cookie.split(";")[0]?.split("=")[1]}`));
  assert.equal(after, null);

  await sql("delete from app_accounts where phone = $1", [phone]);
  await sql("delete from leads where phone = $1", [phone]);
});

test("five failed logins lock the account", async () => {
  const phone = `0913${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const request = new Request("http://localhost/api/auth/login");
  const registered = await registerApplicant(
    { fullName: "قفل آزمون", phone, password: "lock-pass-1" },
    request,
  );
  assert.equal(registered.ok, true);
  for (let i = 0; i < 5; i++) {
    const failed = await loginWithPassword(phone, "nope-nope", request);
    assert.equal(failed.ok, false);
  }
  const locked = await loginWithPassword(phone, "lock-pass-1", request);
  assert.equal(locked.ok, false);
  const row = await sqlOne<{ locked_until: string | null }>("select locked_until from app_accounts where phone = $1", [phone]);
  assert.equal(Boolean(row?.locked_until), true);
  await sql("delete from app_accounts where phone = $1", [phone]);
  await sql("delete from leads where phone = $1", [phone]);
});

test("staff password login opens a staff session", async () => {
  const staffId = randomUUID();
  const email = `staff_${staffId.slice(0, 8)}@example.com`;
  await sql(
    `insert into staff_members (id, full_name, email, role, active, commission_rate, is_sample) values ($1,'کارمند آزمون',$2,'consultant',true,0,false)`,
    [staffId, email],
  );
  const { ensureStaffAccount } = await import("./app_session");
  const account = await ensureStaffAccount({ id: staffId, full_name: "کارمند آزمون", email, phone: null });
  await setAccountPassword(account.id, "staff-pass-1");
  const request = new Request("http://localhost/api/auth/login");
  const logged = await loginWithPassword(email, "staff-pass-1", request);
  assert.equal(logged.ok, true);
  if (logged.ok) {
    assert.equal(logged.home, "/crm");
    const token = logged.cookie.split(";")[0]?.split("=")[1] ?? "";
    const staff = await requireStaff(requestWithCookie(`${SESSION_COOKIE}=${token}`));
    assert.equal(staff instanceof Response, false);
  }
  await sql("delete from app_accounts where staff_id = $1", [staffId]);
  await sql("delete from staff_members where id = $1", [staffId]);
});
