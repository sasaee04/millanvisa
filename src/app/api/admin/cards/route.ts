import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { requireAdminPanel } from "@/lib/admin_guard";
import { writeAudit } from "@/lib/audit";

function parse<T>(value: T | string, fallback: T): T {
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
    const format = url.searchParams.get("format");
    if (id && (format === "word" || format === "print")) {
      const card = await sqlOne<Record<string, unknown>>("select * from service_cards where id = $1", [id]);
      if (!card) return json({ error: "شناسنامه پیدا نشد" }, 404);
      const html = cardHtml(card);
      if (format === "word") {
        return new Response(html, {
          headers: {
            "content-type": "application/msword; charset=utf-8",
            "content-disposition": `attachment; filename="service-card.doc"`,
            "cache-control": "private, no-store",
          },
        });
      }
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
    }
    const cards = await sql("select * from service_cards order by title");
    const archive = await sql("select * from document_archive order by created_at desc limit 80");
    const processes = await sql("select id, name from process_defs order by name");
    return json({ cards, archive, processes });
  });
}

export async function PUT(request: Request) {
  return withStaff(request, async (staff) => {
    const denied = await requireAdminPanel();
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body?.id) return json({ error: "شناسنامه لازم است" }, 400);
    const card = await sqlOne<{ id: string; version: number }>("select id, version from service_cards where id = $1", [String(body.id)]);
    if (!card) return json({ error: "شناسنامه پیدا نشد" }, 404);
    await sql(
      `update service_cards set
         title = coalesce($1, title), goal = $2, sipoc = $3::jsonb, steps = $4::jsonb, roles = $5::jsonb,
         documents = $6::jsonb, kpis = $7::jsonb, risks = $8::jsonb, tariff = $9, sla = $10,
         status = $11, version = version + 1, updated_at = now(), updated_by = $12
       where id = $13`,
      [
        body.title ? String(body.title).slice(0, 160) : null,
        body.goal ? String(body.goal).slice(0, 800) : null,
        JSON.stringify(body.sipoc ?? {}),
        JSON.stringify(body.steps ?? []),
        JSON.stringify(body.roles ?? []),
        JSON.stringify(body.documents ?? []),
        JSON.stringify(body.kpis ?? []),
        JSON.stringify(body.risks ?? []),
        body.tariff ? String(body.tariff).slice(0, 200) : null,
        body.sla ? String(body.sla).slice(0, 200) : null,
        body.status === "published" ? "published" : "draft",
        staffActor(staff),
        card.id,
      ],
    );
    await sql(
      `insert into document_archive (id, card_id, title, kind, body, created_by) values ($1,$2,$3,'card',$4,$5)`,
      [randomUUID(), card.id, String(body.title ?? "شناسنامه"), JSON.stringify(body), staffActor(staff)],
    );
    await writeAudit({ actor: staffActor(staff), action: "update", entity: "service_cards", entityId: card.id, summary: "شناسنامه خدمت ذخیره شد" });
    return json({ ok: true });
  });
}

function cardHtml(card: Record<string, unknown>) {
  const sipoc = parse(card.sipoc as Record<string, string> | string, {});
  const list = (value: unknown) => parse(value as string[] | string, []).map((item) => `<li>${escapeHtml(String(item))}</li>`).join("");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(String(card.title ?? ""))}</title>
  <style>body{font-family:Tahoma,sans-serif;padding:24px;line-height:1.8} h1{font-size:22px} table{width:100%;border-collapse:collapse} td,th{border:1px solid #ccc;padding:8px;text-align:right}</style>
  </head><body>
  <h1>${escapeHtml(String(card.title ?? ""))}</h1>
  <p>${escapeHtml(String(card.goal ?? ""))}</p>
  <h2>SIPOC</h2>
  <table>
    <tr><th>تأمین‌کننده</th><td>${escapeHtml(sipoc.suppliers ?? "")}</td></tr>
    <tr><th>ورودی</th><td>${escapeHtml(sipoc.inputs ?? "")}</td></tr>
    <tr><th>فرایند</th><td>${escapeHtml(sipoc.process ?? "")}</td></tr>
    <tr><th>خروجی</th><td>${escapeHtml(sipoc.outputs ?? "")}</td></tr>
    <tr><th>مشتری</th><td>${escapeHtml(sipoc.customers ?? "")}</td></tr>
  </table>
  <h2>مراحل</h2><ol>${list(card.steps)}</ol>
  <h2>نقش‌ها</h2><ul>${list(card.roles)}</ul>
  <h2>مدارک</h2><ul>${list(card.documents)}</ul>
  <h2>شاخص‌ها</h2><ul>${list(card.kpis)}</ul>
  <h2>ریسک‌ها</h2><ul>${list(card.risks)}</ul>
  <p>تعرفه: ${escapeHtml(String(card.tariff ?? "—"))}</p>
  <p>SLA: ${escapeHtml(String(card.sla ?? "—"))}</p>
  <p>صدور ویزا یا اقامت تضمین نمی‌شود.</p>
  </body></html>`;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
