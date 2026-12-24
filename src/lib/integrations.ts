export type IntegrationStatus = {
  id: string;
  label: string;
  live: boolean;
  secrets: string[];
  mode: "live" | "demo";
  note: string;
};

function present(name: string) {
  return Boolean(process.env[name]?.trim());
}

export function integrationStatuses(): IntegrationStatus[] {
  const smsLive = present("KAVENEGAR_API_KEY") || present("SMSIR_API_KEY");
  const adsLive =
    present("GOOGLE_ADS_DEVELOPER_TOKEN") &&
    present("GOOGLE_ADS_CUSTOMER_ID") &&
    present("GOOGLE_ADS_CLIENT_ID") &&
    present("GOOGLE_ADS_CLIENT_SECRET") &&
    present("GOOGLE_ADS_REFRESH_TOKEN");
  return [
    {
      id: "gemini",
      label: "دستیار Gemini",
      live: present("GEMINI_API_KEY"),
      secrets: ["GEMINI_API_KEY"],
      mode: present("GEMINI_API_KEY") ? "live" : "demo",
      note: present("GEMINI_API_KEY") ? "کلید روی سرور تنظیم شده است." : "بدون کلید، دستیار و مهارت‌ها پیام کمبود کلید می‌دهند.",
    },
    {
      id: "sms",
      label: "پیامک کاوه‌نگار / sms.ir",
      live: smsLive,
      secrets: ["KAVENEGAR_API_KEY", "SMSIR_API_KEY"],
      mode: smsLive ? "live" : "demo",
      note: smsLive ? "ارسال واقعی پس از تأیید کارشناس انجام می‌شود." : "حالت نمایشی: پیش‌نویس ساخته می‌شود و پیامکی ارسال نمی‌شود.",
    },
    {
      id: "telegram",
      label: "ربات و کانال تلگرام",
      live: present("TELEGRAM_BOT_TOKEN"),
      secrets: ["TELEGRAM_BOT_TOKEN"],
      mode: present("TELEGRAM_BOT_TOKEN") ? "live" : "demo",
      note: present("TELEGRAM_BOT_TOKEN") ? "توکن ربات تنظیم شده است." : "حالت نمایشی: پست و دریافت سرنخ فقط در صف داخلی ثبت می‌شود.",
    },
    {
      id: "meta",
      label: "اینستاگرام / متا",
      live: present("META_ACCESS_TOKEN"),
      secrets: ["META_ACCESS_TOKEN"],
      mode: present("META_ACCESS_TOKEN") ? "live" : "demo",
      note: present("META_ACCESS_TOKEN") ? "توکن متا تنظیم شده است." : "حالت نمایشی: تقویم و کپشن ساخته می‌شود و انتشار واقعی انجام نمی‌شود.",
    },
    {
      id: "ga4",
      label: "Google Analytics 4",
      live: present("GA4_PROPERTY_ID") && present("GA4_CREDENTIALS_JSON"),
      secrets: ["GA4_PROPERTY_ID", "GA4_CREDENTIALS_JSON"],
      mode: present("GA4_PROPERTY_ID") && present("GA4_CREDENTIALS_JSON") ? "live" : "demo",
      note:
        present("GA4_PROPERTY_ID") && present("GA4_CREDENTIALS_JSON")
          ? "اتصال GA4 آماده است."
          : "حالت نمایشی: ترافیک و منبع‌ها از داده نمونه نشان داده می‌شود.",
    },
    {
      id: "ads",
      label: "Google Ads",
      live: adsLive,
      secrets: [
        "GOOGLE_ADS_DEVELOPER_TOKEN",
        "GOOGLE_ADS_CUSTOMER_ID",
        "GOOGLE_ADS_CLIENT_ID",
        "GOOGLE_ADS_CLIENT_SECRET",
        "GOOGLE_ADS_REFRESH_TOKEN",
      ],
      mode: adsLive ? "live" : "demo",
      note: adsLive ? "اتصال Google Ads آماده است." : "حالت نمایشی: برنامه کمپین، متن آگهی و UTM ساخته می‌شود.",
    },
    {
      id: "zarinpal",
      label: "زرین‌پال",
      live: present("ZARINPAL_MERCHANT_ID"),
      secrets: ["ZARINPAL_MERCHANT_ID"],
      mode: present("ZARINPAL_MERCHANT_ID") ? "live" : "demo",
      note: present("ZARINPAL_MERCHANT_ID") ? "پذیرنده زرین‌پال تنظیم شده است." : "حالت نمایشی: لینک پرداخت ساخته می‌شود و پرداخت واقعی انجام نمی‌شود.",
    },
    {
      id: "idpay",
      label: "آیدی‌پی",
      live: present("IDPAY_API_KEY"),
      secrets: ["IDPAY_API_KEY"],
      mode: present("IDPAY_API_KEY") ? "live" : "demo",
      note: present("IDPAY_API_KEY") ? "کلید آیدی‌پی تنظیم شده است." : "حالت نمایشی: لینک پرداخت ساخته می‌شود و پرداخت واقعی انجام نمی‌شود.",
    },
    {
      id: "whatsapp",
      label: "واتس‌اپ بیزنس",
      live: present("WHATSAPP_TOKEN") && present("WHATSAPP_PHONE_NUMBER_ID"),
      secrets: ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_VERIFY_TOKEN", "WHATSAPP_APP_SECRET"],
      mode: present("WHATSAPP_TOKEN") && present("WHATSAPP_PHONE_NUMBER_ID") ? "live" : "demo",
      note: present("WHATSAPP_TOKEN") && present("WHATSAPP_PHONE_NUMBER_ID")
        ? "واتس‌اپ کلود آماده است. ارسال پس از تأیید کارشناس انجام می‌شود."
        : "حالت نمایشی: پیام ورودی در صندوق ثبت می‌شود و ارسال واقعی انجام نمی‌شود.",
    },
    {
      id: "bpms",
      label: "اتصال به BPMS ملاصدرا",
      live: present("OPERATON_BASE_URL") && present("OPERATON_TOKEN"),
      secrets: ["OPERATON_BASE_URL", "OPERATON_TOKEN"],
      mode: present("OPERATON_BASE_URL") && present("OPERATON_TOKEN") ? "live" : "demo",
      note: present("OPERATON_BASE_URL") && present("OPERATON_TOKEN")
        ? "نشانی و توکن تنظیم شده‌اند. اتصال واقعی موتور فرایند هنوز در حالت آماده‌سازی است."
        : "حالت نمایشی: نگاشت خدمت به کلید فرایند ذخیره می‌شود و تماسی با BPMS برقرار نمی‌شود.",
    },
    {
      id: "webhook",
      label: "وب‌هوک جذب سرنخ",
      live: present("INTAKE_WEBHOOK_TOKEN"),
      secrets: ["INTAKE_WEBHOOK_TOKEN"],
      mode: present("INTAKE_WEBHOOK_TOKEN") ? "live" : "demo",
      note: "فرستنده باید توکن را در سربرگ x-milan-token بفرستد. روی اپ خصوصی، تماس بیرونی به اپ نمی‌رسد.",
    },
  ];
}

export async function sendSmsDemoOrLive(phone: string, body: string) {
  const kavenegar = process.env.KAVENEGAR_API_KEY?.trim();
  const smsir = process.env.SMSIR_API_KEY?.trim();
  if (!kavenegar && !smsir) {
    return { ok: true, mode: "demo" as const, detail: "پیامک در حالت نمایشی ثبت شد و ارسال نشد." };
  }
  try {
    if (kavenegar) {
      const url = `https://api.kavenegar.com/v1/${encodeURIComponent(kavenegar)}/sms/send.json`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ receptor: phone, message: body }),
      });
      if (!response.ok) return { ok: false, mode: "live" as const, detail: "ارسال کاوه‌نگار ناموفق بود." };
      return { ok: true, mode: "live" as const, detail: "پیامک با کاوه‌نگار ارسال شد." };
    }
    const response = await fetch("https://api.sms.ir/v1/send/bulk", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": smsir ?? "",
      },
      body: JSON.stringify({ lineNumber: "", messageText: body, mobiles: [phone] }),
    });
    if (!response.ok) return { ok: false, mode: "live" as const, detail: "ارسال sms.ir ناموفق بود." };
    return { ok: true, mode: "live" as const, detail: "پیامک با sms.ir ارسال شد." };
  } catch {
    return { ok: false, mode: "live" as const, detail: "ارتباط با درگاه پیامک برقرار نشد." };
  }
}
