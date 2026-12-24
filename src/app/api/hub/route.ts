import { randomUUID } from "node:crypto";
import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { campaignRoi, draftOutbox } from "@/lib/os";
import { integrationStatuses, sendSmsDemoOrLive } from "@/lib/integrations";
import { loadAds, loadGa4 } from "@/lib/google";
import { publishMeta, sendTelegram } from "@/lib/channels";
import { generateGemini } from "@/lib/gemini";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/os";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff.email);
    if (!can(role, "marketing") && role !== "admin") return json({ error: "دسترسی بازاریابی ندارید" }, 403);
    const [campaigns, posts, roi, optOuts, ga4, ads] = await Promise.all([
      sql("select * from campaigns order by created_at desc"),
      sql("select * from content_posts order by scheduled_at nulls last"),
      campaignRoi(),
      sql("select phone, reason from opt_outs order by created_at desc"),
      loadGa4(),
      loadAds(),
    ]);
    return json({ campaigns, posts, roi, optOuts, ga4, ads, integrations: integrationStatuses() });
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff.email);
    if (!can(role, "marketing") && role !== "admin" && role !== "sales_manager") {
      return json({ error: "دسترسی بازاریابی ندارید" }, 403);
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const action = String(body?.action ?? "");
    if (action === "campaign") {
      const name = String(body?.name ?? "").trim();
      if (!name) return json({ error: "نام کمپین لازم است" }, 400);
      const id = randomUUID();
      await sql(
        "insert into campaigns (id, name, channel, utm_campaign, status, budget_note, is_sample) values ($1,$2,$3,$4,'draft',$5,false)",
        [id, name, String(body?.channel ?? "instagram"), String(body?.utm_campaign ?? name), String(body?.budget_note ?? "")],
      );
      return json({ id }, 201);
    }
    if (action === "post") {
      const title = String(body?.title ?? "").trim();
      const text = String(body?.body ?? "").trim();
      if (!title || !text) return json({ error: "عنوان و متن لازم است" }, 400);
      const id = randomUUID();
      await sql(
        "insert into content_posts (id, campaign_id, channel, title, body, scheduled_at, status, is_sample) values ($1,$2,$3,$4,$5,$6,'draft',false)",
        [id, body?.campaign_id ? String(body.campaign_id) : null, String(body?.channel ?? "instagram"), title, text, body?.scheduled_at ? String(body.scheduled_at) : null],
      );
      return json({ id }, 201);
    }
    if (action === "publish") {
      if (!body?.confirm) return json({ error: "تأیید انتشار لازم است" }, 400);
      const id = String(body?.id ?? "");
      const post = (await sql<{ id: string; channel: string; body: string; title: string }>("select id, channel, body, title from content_posts where id = $1", [id]))[0];
      if (!post) return json({ error: "پست پیدا نشد" }, 404);
      let detail = "خروجی برای انتشار دستی آماده شد.";
      if (post.channel === "telegram") {
        const sent = await sendTelegram(String(body?.chat_id ?? "@milanvisa"), `${post.title}\n\n${post.body}`);
        detail = sent.detail;
      } else if (post.channel === "instagram" || post.channel === "facebook") {
        const sent = await publishMeta(post.body);
        detail = sent.detail;
      }
      await sql("update content_posts set status = 'queued' where id = $1", [id]);
      return json({ ok: true, detail });
    }
    if (action === "sms_campaign") {
      if (!body?.confirm) return json({ error: "تأیید ارسال پیامک لازم است" }, 400);
      const text = String(body?.body ?? "").trim();
      if (!text) return json({ error: "متن پیامک لازم است" }, 400);
      const leads = await sql<{ phone: string | null }>(
        "select phone from leads where phone is not null and phone not in (select phone from opt_outs) limit 50",
      );
      const results = [];
      for (const lead of leads) {
        if (!lead.phone) continue;
        results.push(await sendSmsDemoOrLive(lead.phone, text));
      }
      return json({ ok: true, count: results.length, mode: results[0]?.mode ?? "demo" });
    }
    if (action === "opt_out") {
      const phone = String(body?.phone ?? "").trim();
      if (!phone) return json({ error: "شماره لازم است" }, 400);
      await sql("insert into opt_outs (id, phone, reason) values ($1,$2,$3) on conflict (phone) do nothing", [
        randomUUID(),
        phone,
        String(body?.reason ?? "انصراف"),
      ]);
      return json({ ok: true });
    }
    if (action === "draft_sms") {
      const id = await draftOutbox({ channel: "sms", body: String(body?.body ?? ""), recipient: body?.phone ? String(body.phone) : null });
      return json({ id });
    }
    if (action === "strategist") {
      const roi = await campaignRoi();
      const ga4 = await loadGa4();
      const result = await generateGemini({
        system: "تو استراتژیست بازاریابی میلان ویزا هستی. فارسی بنویس. صدور ویزا را تضمین نکن. اقدام‌های هفته را مشخص و قابل اجرا پیشنهاد بده.",
        user: `قیف منبع تا درآمد: ${JSON.stringify(roi).slice(0, 2500)}\nGA4 (${ga4.mode}): جلسات ${ga4.sessions}، تبدیل ${ga4.conversions}، منبع‌ها ${JSON.stringify(ga4.sources)}`,
      });
      if (!result.ok) return json({ error: result.error, missingKey: result.missingKey ?? false }, result.missingKey ? 503 : 502);
      return json({ text: result.text, model: result.model });
    }
    if (action === "caption") {
      const result = await generateGemini({
        system: "برای اینستاگرام میلان ویزا کپشن فارسی، هشتگ و اسکریپت ریلز بنویس. تضمین ویزا نده. مشاوره رایگان دفتر ونک را ذکر کن.",
        user: String(body?.topic ?? "اقامت تمکن مالی اسپانیا"),
      });
      if (!result.ok) return json({ error: result.error, missingKey: result.missingKey ?? false }, result.missingKey ? 503 : 502);
      return json({ text: result.text });
    }
    return json({ error: "اقدام نامعتبر" }, 400);
  });
}
