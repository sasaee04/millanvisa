import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { canonicalPhone } from "./intake_public";
import { nextLeadCode } from "./queries";

export const SESSION_COOKIE = "mv_session";
const SESSION_DAYS = 14;
const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;
export const LOGIN_ERROR = "نام کاربری یا رمز عبور نادرست است";

export type AccountKind = "staff" | "applicant";

export type AppAccount = {
  id: string;
  kind: AccountKind;
  staff_id: string | null;
  lead_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  password_salt: string | null;
  password_hash: string | null;
  active: boolean;
  failed_logins: number;
  locked_until: string | null;
  onboarding_done: boolean;
};

const cookieBox = new AsyncLocalStorage<{ cookie?: string }>();

export function runWithSessionCookie<T>(fn: () => Promise<T>) {
  return cookieBox.run({}, fn);
}

export function rememberSessionCookie(cookie: string) {
  const box = cookieBox.getStore();
  if (box) box.cookie = cookie;
}

export function pendingSessionCookie() {
  return cookieBox.getStore()?.cookie;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function readCookie(request: Request, name: string) {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

export function sessionCookie(token: string, request: Request, maxAge = SESSION_DAYS * 24 * 60 * 60) {
  const forwarded = request.headers.get("x-forwarded-proto") ?? "";
  const secure = forwarded === "https" || new URL(request.url).protocol === "https:" || process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(request: Request) {
  return sessionCookie("", request, 0);
}

export function normalizeUsername(value: string) {
  const trimmed = value.trim();
  if (trimmed.includes("@")) return { email: trimmed.toLowerCase(), phone: "" };
  const phone = canonicalPhone(trimmed);
  return { email: "", phone };
}

export async function findAccount(username: string) {
  const { email, phone } = normalizeUsername(username);
  if (email) {
    return sqlOne<AppAccount>("select * from app_accounts where lower(email) = $1", [email]);
  }
  if (/^09\d{9}$/.test(phone)) {
    return sqlOne<AppAccount>("select * from app_accounts where phone = $1", [phone]);
  }
  return null;
}

export async function accountById(id: string) {
  return sqlOne<AppAccount>("select * from app_accounts where id = $1", [id]);
}

export async function sessionAccount(request: Request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await sqlOne<AppAccount & { session_id: string }>(
    `select a.*, s.id as session_id
     from app_sessions s
     join app_accounts a on a.id = s.account_id
     where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()`,
    [hashToken(token)],
  );
  if (!row || !row.active) return null;
  return row;
}

export async function createSession(accountId: string, request: Request) {
  const token = randomBytes(32).toString("hex");
  await sql(
    `insert into app_sessions (id, account_id, token_hash, expires_at)
     values ($1,$2,$3, now() + ($4 || ' days')::interval)`,
    [randomUUID(), accountId, hashToken(token), String(SESSION_DAYS)],
  );
  const cookie = sessionCookie(token, request);
  rememberSessionCookie(cookie);
  return cookie;
}

export async function revokeSession(request: Request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) {
    await sql("update app_sessions set revoked_at = now() where token_hash = $1 and revoked_at is null", [hashToken(token)]);
  }
  const cookie = clearSessionCookie(request);
  rememberSessionCookie(cookie);
  return cookie;
}

export async function setAccountPassword(accountId: string, password: string) {
  const problem = passwordProblem(password);
  if (problem) return { ok: false as const, error: problem };
  const hashed = await hashPassword(password);
  await sql(
    `update app_accounts
     set password_salt = $1, password_hash = $2, failed_logins = 0, locked_until = null, updated_at = now()
     where id = $3`,
    [hashed.salt, hashed.hash, accountId],
  );
  await sql("update app_sessions set revoked_at = now() where account_id = $1 and revoked_at is null", [accountId]);
  return { ok: true as const };
}

export async function ensureStaffAccount(staff: { id: string; full_name: string | null; email: string | null; phone: string | null }) {
  const existing = await sqlOne<AppAccount>("select * from app_accounts where staff_id = $1", [staff.id]);
  if (existing) return existing;
  const id = randomUUID();
  const email = staff.email?.toLowerCase() || null;
  const phone = staff.phone || null;
  const emailTaken = email ? await sqlOne("select id from app_accounts where lower(email) = $1", [email]) : null;
  const phoneTaken = phone ? await sqlOne("select id from app_accounts where phone = $1", [phone]) : null;
  await sql(
    `insert into app_accounts (id, kind, staff_id, full_name, email, phone, active)
     values ($1,'staff',$2,$3,$4,$5,true)
     on conflict do nothing`,
    [id, staff.id, staff.full_name || "کارشناس", emailTaken ? null : email, phoneTaken ? null : phone],
  );
  return (await sqlOne<AppAccount>("select * from app_accounts where staff_id = $1", [staff.id]))!;
}

export async function loginWithPassword(username: string, password: string, request: Request) {
  const account = await findAccount(username);
  if (!account || !account.active || !account.password_hash || !account.password_salt) {
    return { ok: false as const, error: LOGIN_ERROR, status: 401 };
  }
  if (account.kind === "staff" && account.staff_id) {
    const staff = await sqlOne<{ active: boolean }>("select active from staff_members where id = $1", [account.staff_id]);
    if (!staff?.active) return { ok: false as const, error: LOGIN_ERROR, status: 401 };
  }
  if (account.locked_until && new Date(account.locked_until).getTime() > Date.now()) {
    return { ok: false as const, error: LOGIN_ERROR, status: 401 };
  }
  const valid = await verifyPassword(password, account.password_salt, account.password_hash);
  if (!valid) {
    const failed = account.failed_logins + 1;
    const locked = failed >= LOCK_AFTER;
    await sql(
      `update app_accounts
       set failed_logins = $1,
           locked_until = case when $2 then now() + ($3 || ' minutes')::interval else locked_until end,
           updated_at = now()
       where id = $4`,
      [locked ? 0 : failed, locked, String(LOCK_MINUTES), account.id],
    );
    return { ok: false as const, error: LOGIN_ERROR, status: 401 };
  }
  await sql("update app_accounts set failed_logins = 0, locked_until = null, updated_at = now() where id = $1", [account.id]);
  const cookie = await createSession(account.id, request);
  return { ok: true as const, account, home: account.kind === "applicant" ? "/me" : "/crm", cookie };
}

export async function registerApplicant(input: { fullName: string; phone: string; email?: string; password: string }, request: Request) {
  const name = input.fullName.trim().replace(/\s+/g, " ").slice(0, 120);
  const phone = canonicalPhone(input.phone);
  const email = (input.email ?? "").trim().toLowerCase().slice(0, 160);
  const problem = passwordProblem(input.password);
  if (name.length < 2) return { ok: false as const, error: "نام لازم است", status: 400 };
  if (!/^09\d{9}$/.test(phone)) return { ok: false as const, error: "شماره همراه نامعتبر است", status: 400 };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false as const, error: "ایمیل نامعتبر است", status: 400 };
  if (problem) return { ok: false as const, error: problem, status: 400 };
  if (await sqlOne("select id from app_accounts where phone = $1", [phone])) {
    return { ok: false as const, error: "این شماره قبلاً ثبت شده است. وارد شوید.", status: 409 };
  }
  if (email && (await sqlOne("select id from app_accounts where lower(email) = $1", [email]))) {
    return { ok: false as const, error: "این ایمیل قبلاً ثبت شده است. وارد شوید.", status: 409 };
  }

  let lead = await sqlOne<{ id: string }>("select id from leads where phone = $1 order by created_at asc limit 1", [phone]);
  if (!lead) {
    const leadId = randomUUID();
    await sql(
      `insert into leads (id, code, full_name, phone, email, source, stage, notes, lifecycle_stage, is_sample)
       values ($1,$2,$3,$4,$5,'form','new','ثبت‌نام متقاضی','applicant',false)`,
      [leadId, await nextLeadCode(), name, phone, email || null],
    );
    lead = { id: leadId };
  } else {
    await sql(
      `update leads set lifecycle_stage = case when coalesce(lifecycle_stage, 'lead') = 'lead' then 'applicant' else lifecycle_stage end,
         email = coalesce(email, $2), updated_at = now() where id = $1`,
      [lead.id, email || null],
    );
  }

  const hashed = await hashPassword(input.password);
  const accountId = randomUUID();
  await sql(
    `insert into app_accounts (id, kind, lead_id, full_name, email, phone, password_salt, password_hash, active)
     values ($1,'applicant',$2,$3,$4,$5,$6,$7,true)`,
    [accountId, lead.id, name, email || null, phone, hashed.salt, hashed.hash],
  );
  const cookie = await createSession(accountId, request);
  const account = await accountById(accountId);
  return { ok: true as const, account, home: "/me", cookie };
}

export function homeFor(kind: AccountKind) {
  return kind === "applicant" ? "/me" : "/crm";
}
