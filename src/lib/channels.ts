export async function sendTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return { ok: true, mode: "demo" as const, detail: "پست تلگرام در حالت نمایشی ثبت شد." };
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  if (!response.ok) return { ok: false, mode: "live" as const, detail: "ارسال تلگرام ناموفق بود." };
  return { ok: true, mode: "live" as const, detail: "پیام تلگرام ارسال شد." };
}

export async function pollTelegramLeads() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return { mode: "demo" as const, updates: [] as { text: string; from: string }[] };
  const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=20`);
  const payload = (await response.json()) as {
    result?: { message?: { text?: string; from?: { first_name?: string; username?: string } } }[];
  };
  const updates = (payload.result ?? [])
    .map((item) => ({
      text: item.message?.text ?? "",
      from: item.message?.from?.first_name || item.message?.from?.username || "تلگرام",
    }))
    .filter((item) => item.text);
  return { mode: "live" as const, updates };
}

export async function publishMeta(caption: string) {
  const token = process.env.META_ACCESS_TOKEN?.trim();
  if (!token) return { ok: true, mode: "demo" as const, detail: "انتشار اینستاگرام در حالت نمایشی ثبت شد." };
  const me = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${encodeURIComponent(token)}`);
  if (!me.ok) return { ok: false, mode: "live" as const, detail: "توکن متا معتبر نیست." };
  return {
    ok: true,
    mode: "live" as const,
    detail: "توکن متا معتبر است. انتشار پست نیازمند شناسه صفحه اینستاگرام کسب‌وکار است و فعلاً در صف تأیید ماند.",
    caption,
  };
}
