import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { staffAccess, searchAll } from "./os";
import { buildAccess, ensureAdminSeed } from "./access";
import { runWithAccess } from "./access_context";
import { canonicalTrackingCode, trackRequest } from "./intake_public";
import { isLinkToken, newLinkToken } from "./link_token";

test("portal and payment tokens are long random secrets", () => {
  const token = newLinkToken();
  assert.equal(token.length >= 32, true);
  assert.equal(isLinkToken(token), true);
  assert.equal(isLinkToken("sample-portal-fatemeh"), false);
  assert.equal(isLinkToken("pay-abc123"), false);
  assert.equal(isLinkToken("ct-abc123"), false);
});

test("migrated sample links use new tokens and tracking stays limited", async () => {
  const portals = await sql<{ token: string }>("select token from portal_links");
  const payments = await sql<{ token: string; expires_at: string | null }>("select token, expires_at from payment_intents");
  assert.equal(portals.length > 0, true);
  assert.equal(payments.length > 0, true);
  for (const row of portals) assert.equal(isLinkToken(row.token), true);
  for (const row of payments) {
    assert.equal(isLinkToken(row.token), true);
    assert.equal(Boolean(row.expires_at), true);
  }
  const tracked = await trackRequest("REQ-1405-0001");
  assert.equal(tracked?.first_name, "نازنین");
  assert.equal(Boolean(tracked?.stage), true);
  assert.equal(tracked && "full_name" in tracked, false);
  assert.equal(tracked && "phone" in tracked, false);
  assert.equal(JSON.stringify(tracked).includes("0912"), false);
});

test("tracking codes accept old sample codes and reject short guesses", () => {
  assert.equal(canonicalTrackingCode("REQ-1405-0001"), "REQ-1405-0001");
  assert.equal(canonicalTrackingCode("req-1405-7k3m9q2p"), "REQ-1405-7K3M9Q2P");
  assert.equal(canonicalTrackingCode("REQ-1405-12"), null);
  assert.equal(canonicalTrackingCode("REQ-1405-0001-EXTRA-LONG-CODE"), null);
});

test("stored owner stays admin and a later teammate is not promoted", async () => {
  await ensureAdminSeed();
  const previous = await sqlOne<{ owner_sub: string | null; owner_email: string | null; owner_user_id: number | null }>(
    "select owner_sub, owner_email, owner_user_id from app_settings where id = 1",
  );
  const ownerEmail = `owner_${randomUUID().slice(0, 8)}@example.com`;
  const teammateEmail = `mate_${randomUUID().slice(0, 8)}@example.com`;
  await sql(
    `update app_settings set owner_sub = $1, owner_email = $2, owner_user_id = $3 where id = 1`,
    ["user:owner-test", ownerEmail, 4242],
  );
  try {
    const owner = await staffAccess({ email: ownerEmail, name: "مالک آزمون", sub: "user:owner-test", userId: 4242, kind: "person" });
    assert.equal(owner.owner, true);
    assert.equal(owner.realRole, "admin");

    const teammate = await staffAccess({ email: teammateEmail, name: "همکار آزمون", sub: "user:mate-test", userId: 4343, kind: "person" });
    assert.equal(teammate.owner, false);
    assert.equal(teammate.realRole, "viewer");
    const stored = await sqlOne<{ role: string }>("select role from staff_members where lower(email) = $1", [teammateEmail]);
    assert.equal(stored?.role, "viewer");
  } finally {
    await sql("delete from staff_members where lower(email) in ($1, $2)", [ownerEmail, teammateEmail]);
    await sql(
      `update app_settings set owner_sub = $1, owner_email = $2, owner_user_id = $3 where id = 1`,
      [previous?.owner_sub ?? null, previous?.owner_email ?? null, previous?.owner_user_id ?? null],
    );
  }
});

test("empty owner fields do not make every visitor admin", async () => {
  await ensureAdminSeed();
  const previous = await sqlOne<{ owner_sub: string | null; owner_email: string | null; owner_user_id: number | null }>(
    "select owner_sub, owner_email, owner_user_id from app_settings where id = 1",
  );
  const existing = await sql<{ id: string }>("select id from staff_members where is_sample = false");
  const firstEmail = `first_${randomUUID().slice(0, 8)}@example.com`;
  const secondEmail = `second_${randomUUID().slice(0, 8)}@example.com`;
  await sql("update app_settings set owner_sub = null, owner_email = null, owner_user_id = null where id = 1");
  try {
    const first = await staffAccess({ email: firstEmail, name: "اولین ورود", sub: "user:first-test", userId: 5151, kind: "person" });
    const second = await staffAccess({ email: secondEmail, name: "ورود بعدی", sub: "user:second-test", userId: 5252, kind: "person" });
    if (existing.length === 0) {
      assert.equal(first.owner, true);
      assert.equal(second.owner, false);
      assert.equal(second.realRole, "viewer");
    } else {
      assert.equal(second.owner, false);
      assert.notEqual(second.realRole, "admin");
    }
  } finally {
    await sql("delete from staff_members where lower(email) in ($1, $2)", [firstEmail, secondEmail]);
    await sql(
      `update app_settings set owner_sub = $1, owner_email = $2, owner_user_id = $3 where id = 1`,
      [previous?.owner_sub ?? null, previous?.owner_email ?? null, previous?.owner_user_id ?? null],
    );
  }
});

test("own-scope search hides another consultant lead", async () => {
  await ensureAdminSeed();
  const staffA = randomUUID();
  const staffB = randomUUID();
  const leadA = randomUUID();
  const leadB = randomUUID();
  const marker = `SCOPE${randomUUID().slice(0, 6)}`;
  await sql(
    `insert into staff_members (id, full_name, email, role, active, commission_rate, is_sample) values
     ($1,'مشاور الف',$2,'consultant',true,0,false),
     ($3,'مشاور ب',$4,'consultant',true,0,false)`,
    [staffA, `${staffA}@example.com`, staffB, `${staffB}@example.com`],
  );
  await sql(
    `insert into leads (id, code, full_name, phone, source, stage, assignee_id, owner_name, is_sample) values
     ($1,$2,$3,'09120000001','form','new',$4,'مشاور الف',false),
     ($5,$6,$7,'09120000002','form','new',$8,'مشاور ب',false)`,
    [leadA, `MV-${marker}-A`, `${marker} الف`, staffA, leadB, `MV-${marker}-B`, `${marker} ب`, staffB],
  );
  const access = await buildAccess({
    staffId: staffA,
    staffName: "مشاور الف",
    orgUnitId: null,
    realRole: "consultant",
    role: "consultant",
    owner: false,
    preview: false,
    method: "GET",
  });
  try {
    const found = await runWithAccess(access, () => searchAll(marker));
    const ids = (found.leads as { id: string }[]).map((row) => row.id);
    assert.equal(ids.includes(leadA), true);
    assert.equal(ids.includes(leadB), false);
  } finally {
    await sql("delete from leads where id in ($1, $2)", [leadA, leadB]);
    await sql("delete from staff_members where id in ($1, $2)", [staffA, staffB]);
  }
});
