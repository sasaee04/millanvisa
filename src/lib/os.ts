import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { addActivity, getLead, nextLeadCode } from "./queries";
import { fallbackParse } from "./parse-fallback";
import { normalizePhone } from "./format";

type StaffAccess = {
  realRole: string;
  role: string;
  owner: boolean;
  staffId: string | null;
  staffName: string;
  orgUnitId: string | null;
  preview: boolean;
};
type StaffRef = { email: string; name: string; sub?: string; userId?: number; kind?: string; ownerUserId?: number };

async function knownRole(role: string) {
  if (["admin", "sales_manager", "consultant", "accountant", "marketing", "viewer"].includes(role)) return true;
  const row = await sqlOne<{ id: string }>("select id from access_roles where id = $1", [role]).catch(() => null);
  return Boolean(row);
}

async function ownerRecord() {
  return sqlOne<{ owner_sub: string | null; owner_email: string | null; owner_user_id: number | null }>(
    "select owner_sub, owner_email, owner_user_id from app_settings where id = 1",
  );
}

function matchesOwner(staff: StaffRef, owner: { owner_sub: string | null; owner_email: string | null; owner_user_id: number | null } | null) {
  if (!owner) return false;
  const email = staff.email.trim().toLowerCase();
  if (owner.owner_sub && staff.sub && owner.owner_sub === staff.sub) return true;
  if (owner.owner_email && email && owner.owner_email === email) return true;
  if (owner.owner_user_id && staff.userId && owner.owner_user_id === staff.userId) return true;
  if (owner.owner_user_id && staff.ownerUserId && owner.owner_user_id === staff.ownerUserId) return true;
  return false;
}

function ownerKnown(owner: { owner_sub: string | null; owner_email: string | null; owner_user_id: number | null } | null) {
  return Boolean(owner?.owner_sub || owner?.owner_email || owner?.owner_user_id);
}

function identityUserId(staff: StaffRef) {
  if (staff.userId && staff.userId > 0) return staff.userId;
  if (staff.ownerUserId && staff.ownerUserId > 0) return staff.ownerUserId;
  return null;
}

function staffMatchesIdentity(
  staff: StaffRef,
  person: { id: string; email: string | null; identity_sub: string | null; identity_user_id: number | null },
  rowId?: string | null,
) {
  const email = staff.email.trim().toLowerCase();
  const userId = identityUserId(staff);
  return Boolean(
    (staff.sub && person.identity_sub === staff.sub) ||
      (userId && person.identity_user_id === userId) ||
      (email && person.email?.toLowerCase() === email) ||
      (rowId && person.id === rowId),
  );
}

async function claimOwnerIfEligible(staff: StaffRef, rowId?: string | null) {
  const real = await sql<{ id: string; email: string | null; identity_sub: string | null; identity_user_id: number | null; role: string }>(
    `select id, email, identity_sub, identity_user_id, role
     from staff_members
     where is_sample = false and active = true`,
  );
  const admins = real.filter((person) => person.role === "admin");
  const eligible =
    real.length === 0 ||
    (real.length === 1 && staffMatchesIdentity(staff, real[0], rowId)) ||
    (admins.length === 1 && staffMatchesIdentity(staff, admins[0], rowId));
  if (!eligible) return false;
  const claimed = await sqlOne<{ id: number }>(
    `update app_settings
     set owner_sub = $1,
         owner_email = $2,
         owner_user_id = $3
     where id = 1
       and owner_sub is null
       and owner_email is null
       and owner_user_id is null
     returning id`,
    [staff.sub ?? null, staff.email.trim().toLowerCase() || null, identityUserId(staff)],
  );
  return Boolean(claimed);
}

async function rememberOwner(staff: StaffRef) {
  const email = staff.email.trim().toLowerCase() || null;
  await sql(
    `update app_settings
     set owner_sub = coalesce(owner_sub, $1),
         owner_email = coalesce(owner_email, $2),
         owner_user_id = coalesce(owner_user_id, $3)
     where id = 1`,
    [staff.sub ?? null, email, staff.userId || null],
  );
}

async function promoteOwner(staff: StaffRef) {
  await rememberOwner(staff);
  const email = staff.email.trim().toLowerCase();
  await sql(
    `update staff_members
     set role = 'admin', preview_role = null, active = true
     where is_sample = false and (
       ($1 <> '' and identity_sub = $1) or
       ($2 > 0 and identity_user_id = $2) or
       ($3 <> '' and lower(email) = $3)
     )`,
    [staff.sub ?? "", staff.userId || 0, email],
  );
}

type StaffRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  preview_role: string | null;
  active: boolean;
  org_unit_id: string | null;
};

async function findStaff(staff: StaffRef) {
  if (staff.sub) {
    const bySub = await sqlOne<StaffRow>(
      "select id, email, full_name, role, preview_role, active, org_unit_id from staff_members where identity_sub = $1",
      [staff.sub],
    );
    if (bySub) return bySub;
  }
  if (staff.userId && staff.userId > 0) {
    const byUser = await sqlOne<StaffRow>(
      "select id, email, full_name, role, preview_role, active, org_unit_id from staff_members where identity_user_id = $1",
      [staff.userId],
    );
    if (byUser) return byUser;
  }
  const email = staff.email.trim().toLowerCase();
  if (!email) return null;
  return sqlOne<StaffRow>(
    "select id, email, full_name, role, preview_role, active, org_unit_id from staff_members where lower(email) = $1",
    [email],
  );
}

async function bindIdentity(staff: StaffRef, staffId: string) {
  await sql(
    `update staff_members
     set identity_sub = coalesce(identity_sub, $1),
         identity_user_id = coalesce(identity_user_id, $2),
         email = coalesce(email, $3),
         full_name = case when full_name = '' then $4 else full_name end
     where id = $5`,
    [staff.sub ?? null, staff.userId || null, staff.email.trim().toLowerCase() || null, staff.name.slice(0, 120) || "کاربر", staffId],
  );
}

export async function isPlatformOwner(staff: StaffRef) {
  const owner = await ownerRecord();
  if (matchesOwner(staff, owner)) return true;
  if (ownerKnown(owner)) return false;
  const access = await staffAccess(staff);
  return access.owner;
}

export async function staffAccess(staff: StaffRef): Promise<StaffAccess> {
  const email = staff.email.trim().toLowerCase();
  if (!email && !staff.sub) {
    return { realRole: "viewer", role: "viewer", owner: false, staffId: null, staffName: staff.name, orgUnitId: null, preview: false };
  }
  const { ensureAdminSeed } = await import("./access");
  await ensureAdminSeed().catch(() => undefined);

  let owner = await ownerRecord();
  let row = await findStaff(staff);
  let isOwner = matchesOwner(staff, owner);
  if (!isOwner && !ownerKnown(owner) && (await claimOwnerIfEligible(staff, row?.id))) {
    owner = await ownerRecord();
    isOwner = matchesOwner(staff, owner);
  }

  if (!row && (email || staff.sub)) {
    await sql(
      `insert into staff_members (id, full_name, email, role, active, commission_rate, is_sample, identity_sub, identity_user_id)
       values ($1,$2,$3,$4,true,0,false,$5,$6)
       on conflict do nothing`,
      [randomUUID(), staff.name.slice(0, 120) || "کاربر", email || null, isOwner ? "admin" : "viewer", staff.sub ?? null, staff.userId || null],
    );
    row = await findStaff(staff);
  }

  if (row) await bindIdentity(staff, row.id);

  if (isOwner) {
    await rememberOwner(staff);
    if (row) {
      await sql(
        "update staff_members set role = 'admin', preview_role = null, active = true where id = $1 and is_sample = false",
        [row.id],
      );
    } else if (email) {
      await promoteOwner(staff);
    }
    row = await findStaff(staff);
  }

  const storedRole = row?.role ?? "viewer";
  const realRole = isOwner ? "admin" : row?.active && (await knownRole(storedRole)) ? storedRole : "viewer";
  // پیش‌نمایش نقش فقط برای آزمایش است و نباید مالک را از CRM قفل کند.
  const previewRole = !isOwner && realRole === "admin" && row?.preview_role ? row.preview_role : null;
  const preview = Boolean(previewRole && (await knownRole(previewRole)));
  const role = preview && previewRole ? previewRole : realRole;
  if (row?.id) {
    await sql(
      `update staff_members
       set last_activity_at = now(),
           last_login_at = case when last_login_at is null or last_login_at < now() - interval '30 minutes' then now() else last_login_at end
       where id = $1`,
      [row.id],
    ).catch(() => undefined);
  }
  return {
    realRole,
    role,
    owner: isOwner,
    staffId: row?.id ?? null,
    staffName: row?.full_name || staff.name,
    orgUnitId: row?.org_unit_id ?? null,
    preview,
  };
}

export async function currentRole(staff: StaffRef) {
  return (await staffAccess(staff)).role;
}

export async function isOwnerStaff(id: string) {
  const owner = await ownerRecord();
  if (!owner?.owner_email && !owner?.owner_sub && !owner?.owner_user_id) return false;
  const row = await sqlOne<{ email: string | null; identity_sub: string | null; identity_user_id: number | null }>(
    "select email, identity_sub, identity_user_id from staff_members where id = $1",
    [id],
  );
  if (!row) return false;
  return matchesOwner(
    { email: row.email ?? "", name: "", sub: row.identity_sub ?? undefined, userId: row.identity_user_id ?? 0 },
    owner,
  );
}

export async function listStaff() {
  return sql("select * from staff_members order by full_name");
}

export async function listContacts() {
  const { leadScopeClause } = await import("./access");
  const scope = leadScopeClause("l", 1);
  if (!scope.clause) {
    return sql(
      `select c.*, co.name as company_name
       from contacts c left join companies co on co.id = c.company_id
       order by c.created_at desc`,
    );
  }
  return sql(
    `select c.*, co.name as company_name
     from contacts c left join companies co on co.id = c.company_id
     where exists (
       select 1 from leads l
       where (l.contact_id = c.id or (c.phone is not null and l.phone = c.phone))
       ${scope.clause}
     )
     order by c.created_at desc`,
    scope.params,
  );
}

export async function listCompanies() {
  return sql("select * from companies order by name");
}

export async function listTasks(filter?: { today?: boolean; open?: boolean }) {
  const { currentAccess } = await import("./access_context");
  const { leadScopeClause } = await import("./access");
  const access = currentAccess();
  const scope = leadScopeClause("l", 1, access);
  const params = [...scope.params];
  let scopeClause = "";
  if (scope.clause && access) {
    if (access.dataScope === "team" && access.orgUnitId) {
      scopeClause = ` and (
        t.assignee_id in (select id from staff_members where org_unit_id = $1)
        or (t.lead_id is not null and exists (select 1 from leads l where l.id = t.lead_id ${scope.clause}))
      )`;
    } else {
      params.push(access.staffId);
      scopeClause = ` and (
        t.assignee_id = $${params.length}
        or (t.lead_id is not null and exists (select 1 from leads l where l.id = t.lead_id ${scope.clause}))
      )`;
    }
  }
  const todayClause = filter?.today ? " and t.status = 'open' and (t.due_at is null or t.due_at::date <= current_date)" : "";
  return sql(
    `select t.*, l.full_name as lead_name, s.full_name as assignee_name
     from tasks t
     left join leads l on l.id = t.lead_id
     left join staff_members s on s.id = t.assignee_id
     where true${todayClause}${scopeClause}
     order by t.due_at nulls last`,
    params,
  );
}

export async function createTask(input: {
  title: string;
  leadId?: string | null;
  dueAt?: string | null;
  assigneeId?: string | null;
  kind?: string;
  notes?: string | null;
}) {
  const id = randomUUID();
  await sql(
    `insert into tasks (id, title, kind, status, due_at, assignee_id, lead_id, notes, is_sample)
     values ($1,$2,$3,'open',$4,$5,$6,$7,false)`,
    [id, input.title.slice(0, 200), input.kind ?? "followup", input.dueAt ?? null, input.assigneeId ?? null, input.leadId ?? null, input.notes ?? null],
  );
  const { notifyStaff } = await import("./push");
  await notifyStaff("وظیفه جدید", input.title).catch(() => undefined);
  return id;
}

export async function searchAll(q: string) {
  const like = `%${q}%`;
  const { leadScopeClause } = await import("./access");
  const leadScope = leadScopeClause("leads", 2);
  const caseScope = leadScopeClause("l", 2);
  const invoiceScope = leadScopeClause("l", 2);
  const contactScope = leadScopeClause("l", 2);
  const [leads, contacts, cases, invoices] = await Promise.all([
    sql(
      `select id, code, full_name, phone, stage from leads
       where (full_name ilike $1 or phone ilike $1 or code ilike $1)${leadScope.clause}
       limit 8`,
      [like, ...leadScope.params],
    ),
    contactScope.clause
      ? sql(
          `select c.id, c.full_name, c.phone from contacts c
           where (c.full_name ilike $1 or c.phone ilike $1)
             and exists (
               select 1 from leads l
               where (l.contact_id = c.id or (c.phone is not null and l.phone = c.phone))
               ${contactScope.clause}
             )
           limit 8`,
          [like, ...contactScope.params],
        )
      : sql("select id, full_name, phone from contacts where full_name ilike $1 or phone ilike $1 limit 8", [like]),
    sql(
      `select c.id, c.code, c.title, c.stage from cases c
       left join leads l on l.id = c.lead_id
       where (c.title ilike $1 or c.code ilike $1)${caseScope.clause}
       limit 8`,
      [like, ...caseScope.params],
    ),
    sql(
      `select i.id, i.code, i.title, i.status from invoices i
       left join leads l on l.id = i.lead_id
       where (i.title ilike $1 or i.code ilike $1)${invoiceScope.clause}
       limit 8`,
      [like, ...invoiceScope.params],
    ),
  ]);
  return { leads, contacts, cases, invoices };
}

export async function staleLeads(days = 5) {
  const { leadScopeClause } = await import("./access");
  const scope = leadScopeClause("leads", 2);
  return sql(
    `select id, code, full_name, phone, stage, country, service, last_touch_at, updated_at
     from leads
     where stage not in ('approved','lost')
       and coalesce(last_touch_at, updated_at) < now() - ($1 || ' days')::interval
       ${scope.clause}
     order by coalesce(last_touch_at, updated_at)`,
    [String(days), ...scope.params],
  );
}

async function scopedLeadIdSet() {
  const { currentAccess } = await import("./access_context");
  const access = currentAccess();
  if (!access || access.owner || access.adminPanel || access.dataScope === "all") return null;
  const { listLeads } = await import("./queries");
  return new Set((await listLeads()).map((lead) => lead.id));
}

export async function financeSummary() {
  const allowedLeads = await scopedLeadIdSet();
  const invoices = (await sql<{
    id: string;
    code: string;
    title: string;
    status: string;
    total_eur: number;
    paid_eur: number;
    due_at: string | null;
    lead_id: string | null;
  }>("select * from invoices order by created_at desc")).filter((row) => !allowedLeads || (row.lead_id != null && allowedLeads.has(row.lead_id)));
  const invoiceIds = new Set(invoices.map((row) => row.id));
  const payments = (await sql<{ invoice_id: string | null }>("select * from payments order by paid_at desc")).filter(
    (row) => !allowedLeads || (row.invoice_id != null && invoiceIds.has(row.invoice_id)),
  );
  const quotes = (await sql<{ lead_id: string | null }>("select * from quotes order by created_at desc")).filter(
    (row) => !allowedLeads || (row.lead_id != null && allowedLeads.has(row.lead_id)),
  );
  const contracts = (await sql<{
    id: string;
    code: string;
    title: string;
    status: string;
    accept_token: string;
    lead_id: string | null;
    signer_name: string | null;
    accepted_at: string | null;
    portal_token: string | null;
  }>(
    `select c.id, c.code, c.title, c.status, c.accept_token, c.lead_id, c.signer_name, c.accepted_at, p.token as portal_token
     from contracts c
     left join portal_links p on p.contract_id = c.id
     order by c.created_at desc`,
  )).filter((row) => !allowedLeads || (row.lead_id != null && allowedLeads.has(row.lead_id)));
  const installments = (await sql<{ invoice_id: string | null }>("select * from installments order by due_at")).filter(
    (row) => !allowedLeads || (row.invoice_id != null && invoiceIds.has(row.invoice_id)),
  );
  const prices = await sql("select * from price_items order by service, country");
  const staff = await sql<{ id: string; full_name: string; commission_rate: string }>("select id, full_name, commission_rate from staff_members");
  const revenue = invoices.reduce((sum, row) => sum + Number(row.paid_eur), 0);
  const receivables = invoices.reduce((sum, row) => sum + Math.max(0, Number(row.total_eur) - Number(row.paid_eur)), 0);
  const overdue = invoices.filter((row) => row.status !== "paid" && row.due_at && new Date(row.due_at).getTime() < Date.now());
  const commissions = staff.map((person) => {
    const paid = invoices
      .filter((inv) => (inv as { assignee_id?: string }).assignee_id === person.id)
      .reduce((sum, inv) => sum + Number(inv.paid_eur), 0);
    return { name: person.full_name, paid, commission: Math.round(paid * Number(person.commission_rate)) };
  });
  return { invoices, payments, quotes, contracts, prices, installments, revenue, receivables, overdue, commissions };
}

export async function createLeadFromIntake(input: {
  text?: string;
  full_name?: string;
  phone?: string;
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  channel: string;
}) {
  const parsed = input.text ? fallbackParse(input.text) : {};
  const parsedFields = parsed as {
    full_name?: string | null;
    phone?: string | null;
    source?: string | null;
    service?: string | null;
    country?: string | null;
  };
  const fullName = (input.full_name || parsedFields.full_name || "سرنخ ورودی").slice(0, 120);
  const id = randomUUID();
  const code = await nextLeadCode();
  await sql(
    `insert into leads (id, code, full_name, phone, source, service, country, stage, notes, utm_source, utm_medium, utm_campaign, utm_content, sla_due_at, last_touch_at, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,'new',$8,$9,$10,$11,$12, now() + interval '4 hours', now(), false)`,
    [
      id,
      code,
      fullName,
      normalizePhone(input.phone || parsedFields.phone || "") || null,
      input.source || parsedFields.source || "form",
      parsedFields.service ?? null,
      parsedFields.country ?? null,
      input.text?.slice(0, 2000) ?? null,
      input.utm_source ?? null,
      input.utm_medium ?? null,
      input.utm_campaign ?? null,
      input.utm_content ?? null,
    ],
  );
  await sql("insert into intake_log (id, channel, payload, lead_id, status) values ($1,$2,$3,$4,'accepted')", [
    randomUUID(),
    input.channel,
    JSON.stringify(input),
    id,
  ]);
  await addActivity({ leadId: id, actor: "جذب سرنخ", kind: "intake", summary: `سرنخ از ${input.channel} ثبت شد` });
  try {
    const { notifyStaff } = await import("./push");
    await notifyStaff("سرنخ جدید", fullName);
  } catch {
    /* اعلان اختیاری است */
  }
  return { id, code, fullName };
}

export async function draftOutbox(input: { channel: string; recipient?: string | null; body: string; leadId?: string | null }) {
  const id = randomUUID();
  await sql(
    "insert into outbox (id, channel, recipient, body, status, lead_id, needs_confirm, is_sample) values ($1,$2,$3,$4,'draft',$5,true,false)",
    [id, input.channel, input.recipient ?? null, input.body, input.leadId ?? null],
  );
  return id;
}

export async function campaignRoi() {
  const { leadScopeClause } = await import("./access");
  const scope = leadScopeClause("l", 1);
  return sql(
    `select
       coalesce(l.utm_campaign, l.source, 'نامشخص') as campaign,
       coalesce(l.utm_source, l.source, 'نامشخص') as source,
       count(distinct l.id)::int as leads,
       coalesce(sum(i.paid_eur),0)::int as revenue
     from leads l
     left join invoices i on i.lead_id = l.id
     where true${scope.clause}
     group by 1, 2
     order by revenue desc, leads desc`,
    scope.params,
  );
}

export { getLead };
