import { randomUUID } from "node:crypto";
import { withStaff, staffActor } from "@/lib/api";
import { allows } from "@/lib/access";
import { json } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { geminiKeyPresent, generateGemini } from "@/lib/gemini";
import { listRates } from "@/lib/site";

function deny(module: string, action: "view" | "create" | "edit" = "view") {
  if (allows(module, action)) return null;
  return json({ error: "دسترسی این بخش را ندارید" }, 403);
}

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const view = new URL(request.url).searchParams.get("view") ?? "";
    if (view === "posts") {
      const blocked = deny("blog");
      if (blocked) return blocked;
      return json({ posts: await sql(`select id, slug, title, body, status, author_name, created_at from site_posts order by created_at desc`) });
    }
    if (view === "testimonials") {
      const blocked = deny("testimonials");
      if (blocked) return blocked;
      return json({ items: await sql(`select id, display_name, body, rating, status, created_at from site_testimonials order by created_at desc`) });
    }
    if (view === "contacts") {
      const blocked = deny("contact");
      if (blocked) return blocked;
      return json({ items: await sql(`select id, full_name, phone, subject, message, status, created_at from contact_messages order by created_at desc`) });
    }
    if (view === "feedback") {
      const blocked = deny("feedback");
      if (blocked) return blocked;
      return json({ items: await sql(`select id, session_quality, nps_score, comment, created_at from feedback_responses order by created_at desc`) });
    }
    if (view === "tickets") {
      const blocked = deny("tickets");
      if (blocked) return blocked;
      const tickets = await sql(`select id, subject, body, status, created_by, created_at from support_tickets order by created_at desc`);
      return json({ tickets });
    }
    if (view === "ticket") {
      const blocked = deny("tickets");
      if (blocked) return blocked;
      const id = new URL(request.url).searchParams.get("id") ?? "";
      const ticket = await sqlOne(`select id, subject, body, status, created_by, created_at from support_tickets where id = $1`, [id]);
      if (!ticket) return json({ error: "تیکت پیدا نشد" }, 404);
      const messages = await sql(`select id, author_name, body, created_at from ticket_messages where ticket_id = $1 order by created_at`, [id]);
      return json({ ticket, messages });
    }
    if (view === "referrals") {
      const blocked = deny("referral");
      if (blocked) return blocked;
      return json({ items: await sql(`select id, referrer_name, referred_name, referred_phone, note, status, created_at from referrals order by created_at desc`) });
    }
    if (view === "rates") {
      const blocked = deny("currency");
      if (blocked) return blocked;
      return json({ rates: await listRates() });
    }
    if (view === "forum") {
      const blocked = deny("forum");
      if (blocked) return blocked;
      return json({ threads: await sql(`select id, title, body, author_name, created_at from forum_threads order by created_at desc`) });
    }
    if (view === "thread") {
      const blocked = deny("forum");
      if (blocked) return blocked;
      const id = new URL(request.url).searchParams.get("id") ?? "";
      const thread = await sqlOne(`select id, title, body, author_name, created_at from forum_threads where id = $1`, [id]);
      if (!thread) return json({ error: "موضوع پیدا نشد" }, 404);
      const posts = await sql(`select id, body, author_name, created_at from forum_posts where thread_id = $1 order by created_at`, [id]);
      return json({ thread, posts });
    }
    if (view === "resume") {
      const blocked = deny("resume");
      if (blocked) return blocked;
      const row = await sqlOne(`select id, full_name, education, work_history, languages, updated_at from resume_drafts where staff_email = $1 order by updated_at desc limit 1`, [staff.email ?? staffActor(staff)]);
      return json({ resume: row });
    }
    if (view === "travel") {
      const blocked = deny("travel_planner");
      if (blocked) return blocked;
      return json({ items: await sql(`select id, title, destination, notes, created_at from travel_plans order by created_at desc`) });
    }
    if (view === "partners") {
      const blocked = deny("partner");
      if (blocked) return blocked;
      return json({
        items: await sql(`select id, full_name, role, active from staff_members where active = true order by full_name`),
      });
    }
    if (view === "embassy") {
      const blocked = deny("embassy_tracker");
      if (blocked) return blocked;
      return json({
        connected: false,
        cases: await sql(`select id, code, title, stage, embassy_at from cases where embassy_at is not null order by embassy_at`),
      });
    }
    if (view === "notifications") {
      const blocked = deny("notifications");
      if (blocked) return blocked;
      const email = staff.email ?? staffActor(staff);
      const approvals = allows("approvals")
        ? await sql<{ id: string; title: string; created_at: string }>(
            `select id, title, created_at from agent_actions where status = 'pending_approval' order by created_at desc limit 20`,
          ).catch(() => [] as { id: string; title: string; created_at: string }[])
        : [];
      const tasks = allows("tasks")
        ? await sql<{ id: string; title: string; due_at: string | null }>(
            `select id, title, due_at from tasks where status = 'open' order by due_at nulls last limit 20`,
          ).catch(() => [] as { id: string; title: string; due_at: string | null }[])
        : [];
      const reads = await sql<{ item_key: string }>(`select item_key from notification_reads where staff_email = $1`, [email]);
      const read = new Set(reads.map((row) => row.item_key));
      const items = [
        ...approvals.map((row) => ({ key: `approval:${row.id}`, title: row.title, href: "/approvals", at: row.created_at, read: read.has(`approval:${row.id}`) })),
        ...tasks.map((row) => ({ key: `task:${row.id}`, title: row.title, href: "/tasks", at: row.due_at, read: read.has(`task:${row.id}`) })),
      ];
      return json({ items });
    }
    if (view === "gemini") {
      return json({ configured: geminiKeyPresent() });
    }
    return json({ error: "نما ناشناخته است" }, 400);
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const kind = String(body?.kind ?? "");
    const actor = staffActor(staff);
    if (kind === "post") {
      const blocked = deny("blog", "create");
      if (blocked) return blocked;
      const title = String(body?.title ?? "").trim().slice(0, 160);
      const text = String(body?.body ?? "").trim().slice(0, 8000);
      if (!title || !text) return json({ error: "عنوان و متن لازم است" }, 400);
      const id = randomUUID();
      const slug = `${Date.now().toString(36)}-${id.slice(0, 8)}`;
      await sql(
        `insert into site_posts (id, slug, title, body, status, author_name) values ($1,$2,$3,$4,'published',$5)`,
        [id, slug, title, text, actor],
      );
      return json({ ok: true, slug });
    }
    if (kind === "testimonial") {
      const blocked = deny("testimonials", "create");
      if (blocked) return blocked;
      const displayName = String(body?.display_name ?? "").trim().slice(0, 80);
      const text = String(body?.body ?? "").trim().slice(0, 2000);
      if (!displayName || !text) return json({ error: "نام و متن نظر لازم است" }, 400);
      await sql(
        `insert into site_testimonials (id, display_name, body, rating, status) values ($1,$2,$3,$4,'published')`,
        [randomUUID(), displayName, text, body?.rating ? Number(body.rating) : null],
      );
      return json({ ok: true });
    }
    if (kind === "ticket") {
      const blocked = deny("tickets", "create");
      if (blocked) return blocked;
      const subject = String(body?.subject ?? "").trim().slice(0, 160);
      const text = String(body?.body ?? "").trim().slice(0, 4000);
      if (!subject || !text) return json({ error: "موضوع و شرح لازم است" }, 400);
      const id = randomUUID();
      await sql(`insert into support_tickets (id, subject, body, created_by) values ($1,$2,$3,$4)`, [id, subject, text, actor]);
      return json({ ok: true, id });
    }
    if (kind === "ticket-reply") {
      const blocked = deny("tickets", "edit");
      if (blocked) return blocked;
      const ticketId = String(body?.ticket_id ?? "");
      const text = String(body?.body ?? "").trim().slice(0, 4000);
      if (!ticketId || !text) return json({ error: "پاسخ خالی است" }, 400);
      await sql(`insert into ticket_messages (id, ticket_id, author_name, body) values ($1,$2,$3,$4)`, [randomUUID(), ticketId, actor, text]);
      await sql(`update support_tickets set updated_at = now() where id = $1`, [ticketId]);
      return json({ ok: true });
    }
    if (kind === "referral") {
      const blocked = deny("referral", "create");
      if (blocked) return blocked;
      const referrer = String(body?.referrer_name ?? "").trim().slice(0, 80);
      const referred = String(body?.referred_name ?? "").trim().slice(0, 80);
      if (!referrer || !referred) return json({ error: "نام معرف و معرفی‌شده لازم است" }, 400);
      await sql(
        `insert into referrals (id, referrer_name, referred_name, referred_phone, note, created_by) values ($1,$2,$3,$4,$5,$6)`,
        [randomUUID(), referrer, referred, String(body?.referred_phone ?? "").trim().slice(0, 40) || null, String(body?.note ?? "").trim().slice(0, 500) || null, actor],
      );
      return json({ ok: true });
    }
    if (kind === "rate") {
      const blocked = deny("currency", "edit");
      if (blocked) return blocked;
      const currency = String(body?.currency ?? "").trim().toUpperCase().slice(0, 8);
      const rate = Number(body?.rate_irr);
      if (!currency || !Number.isFinite(rate) || rate <= 0) return json({ error: "ارز و نرخ معتبر لازم است" }, 400);
      await sql(
        `insert into currency_rates (currency, rate_irr, updated_by, updated_at) values ($1,$2,$3,now())
         on conflict (currency) do update set rate_irr = excluded.rate_irr, updated_by = excluded.updated_by, updated_at = now()`,
        [currency, rate, actor],
      );
      return json({ ok: true });
    }
    if (kind === "thread") {
      const blocked = deny("forum", "create");
      if (blocked) return blocked;
      const title = String(body?.title ?? "").trim().slice(0, 160);
      const text = String(body?.body ?? "").trim().slice(0, 4000);
      if (!title || !text) return json({ error: "عنوان و متن لازم است" }, 400);
      const id = randomUUID();
      await sql(`insert into forum_threads (id, title, body, author_name) values ($1,$2,$3,$4)`, [id, title, text, actor]);
      return json({ ok: true, id });
    }
    if (kind === "forum-reply") {
      const blocked = deny("forum", "create");
      if (blocked) return blocked;
      const threadId = String(body?.thread_id ?? "");
      const text = String(body?.body ?? "").trim().slice(0, 4000);
      if (!threadId || !text) return json({ error: "پاسخ خالی است" }, 400);
      await sql(`insert into forum_posts (id, thread_id, body, author_name) values ($1,$2,$3,$4)`, [randomUUID(), threadId, text, actor]);
      return json({ ok: true });
    }
    if (kind === "resume") {
      const blocked = deny("resume", "edit");
      if (blocked) return blocked;
      const email = staff.email ?? actor;
      const existing = await sqlOne<{ id: string }>(`select id from resume_drafts where staff_email = $1`, [email]);
      const id = existing?.id ?? randomUUID();
      if (existing) {
        await sql(
          `update resume_drafts set full_name=$2, education=$3, work_history=$4, languages=$5, updated_at=now() where id=$1`,
          [id, String(body?.full_name ?? ""), String(body?.education ?? ""), String(body?.work_history ?? ""), String(body?.languages ?? "")],
        );
      } else {
        await sql(
          `insert into resume_drafts (id, staff_email, full_name, education, work_history, languages) values ($1,$2,$3,$4,$5,$6)`,
          [id, email, String(body?.full_name ?? ""), String(body?.education ?? ""), String(body?.work_history ?? ""), String(body?.languages ?? "")],
        );
      }
      return json({ ok: true });
    }
    if (kind === "travel") {
      const blocked = deny("travel_planner", "create");
      if (blocked) return blocked;
      const title = String(body?.title ?? "").trim().slice(0, 160);
      if (!title) return json({ error: "عنوان برنامه لازم است" }, 400);
      await sql(
        `insert into travel_plans (id, title, destination, notes, created_by) values ($1,$2,$3,$4,$5)`,
        [randomUUID(), title, String(body?.destination ?? "").trim().slice(0, 80) || null, String(body?.notes ?? "").trim().slice(0, 2000) || null, actor],
      );
      return json({ ok: true });
    }
    if (kind === "read-notification") {
      const blocked = deny("notifications", "edit");
      if (blocked) return blocked;
      const key = String(body?.key ?? "");
      if (!key) return json({ error: "اعلان مشخص نیست" }, 400);
      await sql(
        `insert into notification_reads (staff_email, item_key) values ($1,$2) on conflict do nothing`,
        [staff.email ?? actor, key],
      );
      return json({ ok: true });
    }
    if (kind === "gemini-draft") {
      const module = String(body?.module ?? "");
      const blocked = deny(module || "assistant", "view");
      if (blocked) return blocked;
      if (!geminiKeyPresent()) return json({ error: "کلید هوش مصنوعی تنظیم نشده است.", missingKey: true }, 400);
      const prompt = String(body?.prompt ?? "").trim().slice(0, 4000);
      if (!prompt) return json({ error: "متن درخواست خالی است" }, 400);
      const result = await generateGemini({
        system: "تو دستیار داخلی میلان ویزا هستی. پیش‌نویس فارسی بنویس. اطلاعات شخصی را تکرار نکن. هیچ نتیجه سفارت یا آمار ساختگی نساز. اگر خدمت بیرونی وصل نیست همان را بگو.",
        user: prompt,
      });
      if (!result.ok) return json({ error: result.error, missingKey: result.missingKey }, 400);
      return json({ text: result.text, draft: true });
    }
    return json({ error: "نوع درخواست ناشناخته است" }, 400);
  });
}
