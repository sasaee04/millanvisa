import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";

async function webpushLib() {
  return import("web-push");
}

async function vapidKeys() {
  const row = await sqlOne<{ vapid_public: string | null; vapid_private: string | null }>(
    "select vapid_public, vapid_private from app_settings where id = 1",
  );
  if (row?.vapid_public && row.vapid_private) return { publicKey: row.vapid_public, privateKey: row.vapid_private };
  const webpush = await webpushLib();
  const keys = webpush.generateVAPIDKeys();
  await sql("update app_settings set vapid_public = $1, vapid_private = $2 where id = 1", [keys.publicKey, keys.privateKey]);
  return keys;
}

export async function publicVapidKey() {
  return (await vapidKeys()).publicKey;
}

export async function savePushSubscription(input: { email?: string | null; endpoint: string; p256dh: string; auth: string }) {
  await sql(
    `insert into push_subscriptions (id, staff_email, endpoint, p256dh, auth)
     values ($1,$2,$3,$4,$5)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, staff_email = excluded.staff_email`,
    [randomUUID(), input.email ?? null, input.endpoint, input.p256dh, input.auth],
  );
}

export async function notifyStaff(title: string, body: string) {
  const keys = await vapidKeys();
  const webpush = await webpushLib();
  webpush.setVapidDetails("mailto:info@milan-visa.com", keys.publicKey, keys.privateKey);
  const rows = await sql<{ endpoint: string; p256dh: string; auth: string }>("select endpoint, p256dh, auth from push_subscriptions");
  for (const row of rows) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify({ title, body }),
      );
    } catch {
      await sql("delete from push_subscriptions where endpoint = $1", [row.endpoint]);
    }
  }
}
