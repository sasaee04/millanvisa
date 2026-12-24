# میلان ویزا

سامانه داخلی کارشناسان موسسه حقوقی بین‌المللی میلان ویزا، به‌همراه چند صفحه عمومی برای متقاضی. رابط فارسی، راست‌به‌چپ، با قلم وزیرمتن و تاریخ شمسی است.

نسخه منتشرشده روی میزبان خصوصی است و ورود با حساب Grok Bot انجام می‌شود. این مخزن فقط کد منبع است و هیچ کلید، توکن یا داده واقعی مشتری در آن نیست.

## امکانات

- میز کار روزانه، سرنخ‌ها، قیف فروش، مخاطبان، پرونده‌ها و کارتابل
- مدارک، قرارداد، پیش‌فاکتور، فاکتور، اقساط و لینک پرداخت
- رزرو مشاوره، فرم درخواست خدمت، و پیگیری عمومی با کد رهگیری
- پرتال متقاضی با لینک غیرقابل حدس و زمان انقضا برای پرداخت
- صندوق پیام، جذب سرنخ از فرم، تلگرام، واتس‌اپ و وب‌هوک
- بازاریابی، سئو، پایگاه دانش، گزارش‌ها و خروجی
- دستیار و مهارت‌های Gemini فقط سمت سرور؛ اطلاعات هویتی پیش از ارسال پوشانده می‌شود
- پیش‌نویس پیام تا تأیید کارشناس ارسال نمی‌شود؛ صف تأیید جداگانه است
- پنل مدیریت: کاربران، نقش‌ها، دسترسی، فرایندها، فرم‌ها، کارتابل و تنظیمات
- مالک سامانه همیشه مدیر است و نقش او پایین آورده نمی‌شود
- کاربر دعوت‌شده به‌صورت پیش‌فرض فقط مشاهده دارد؛ مجوزها سمت سرور بررسی می‌شود
- داده نمونه در پایگاه با برچسب نمونه مشخص شده است
- اگر کلید یک سرویس تنظیم نشده باشد، همان بخش در حالت نمایشی کار می‌کند

## پشته فنی

- Next.js 16 (App Router) و React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL در محیط میزبانی‌شده؛ در اجرای محلی بدون `DATABASE_URL` از PGlite استفاده می‌شود
- مهاجرت‌های SQL در پوشه `migrations`
- تاریخ شمسی با `jalaali-js`، نمودار با Recharts، مدل فرایند با bpmn-js

## اجرای محلی

پیش‌نیاز: Node.js نسخه ۲۰ یا جدیدتر.

```bash
npm install
cp .env.example .env.local
npm run dev
```

سپس `http://localhost:3000` را باز کنید. بدون `DATABASE_URL`، پایگاه محلی در پوشه `.pglite` ساخته می‌شود و مهاجرت‌ها و داده نمونه هنگام اولین اجرا اعمال می‌شوند.

در اجرای محلی، بیننده شبیه‌سازی‌شده در `cursor/identity.dev.js` است. ایمیل پیش‌فرض `dev@example.com` ساختگی است. هویت واقعی افراد را در این فایل ننویسید.

دستورهای دیگر:

```bash
npm test
npm run build
npm start
```

اگر `DATABASE_URL` تنظیم شده باشد، `npm run build` مهاجرت‌ها را هم اجرا می‌کند. برای ساخت محلی، `DATABASE_URL` را خالی بگذارید تا قفل پایگاه محلی با سرور توسعه تداخل نکند.

## متغیرهای محیطی

فقط نام متغیرها آمده است. مقدار را در `.env.local` یا در تنظیمات میزبان بگذارید و در گیت ثبت نکنید. فایل `.env.example` فقط جای خالی دارد.

پایگاه داده:

- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED`

هوش مصنوعی:

- `GEMINI_API_KEY`

پرداخت:

- `ZARINPAL_MERCHANT_ID`
- `IDPAY_API_KEY`

پیام و جذب سرنخ:

- `TELEGRAM_BOT_TOKEN`
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_APP_SECRET`
- `META_ACCESS_TOKEN`
- `INTAKE_WEBHOOK_TOKEN`
- `KAVENEGAR_API_KEY`
- `SMSIR_API_KEY`

اتصال به BPMS ملاصدرا:

- `OPERATON_BASE_URL`
- `OPERATON_TOKEN`

آمار و تبلیغات گوگل:

- `GA4_PROPERTY_ID`
- `GA4_CREDENTIALS_JSON`
- `GOOGLE_ADS_DEVELOPER_TOKEN`
- `GOOGLE_ADS_CUSTOMER_ID`
- `GOOGLE_ADS_CLIENT_ID`
- `GOOGLE_ADS_CLIENT_SECRET`
- `GOOGLE_ADS_REFRESH_TOKEN`

میزبان، هنگام انتشار، این دو را خودش تنظیم می‌کند و برای اجرای محلی لازم نیستند:

- `CURSOR_APP_ID`
- `CURSOR_APP_IDENTITY_ISSUER`

## داده و حریم خصوصی

ردیف‌های نمونه با `is_sample` مشخص شده‌اند و ساختگی‌اند. داده واقعی مشتری، شماره تماس واقعی، یا کلید سرویس را در مخزن commit نکنید. صفحه پیگیری عمومی فقط نام کوچک، مرحله، وضعیت، خدمت و کد رهگیری را نشان می‌دهد.

---

# Milan Visa

Internal staff system for the Milan Visa international legal practice, plus a few public pages for applicants. The interface is Persian, right-to-left, with the Vazirmatn typeface and Jalali dates.

The published app is private and signs staff in with a Grok Bot account. This repository is source code only. It does not contain API keys, tokens, or real client records.

## Features

- Daily desk, leads, sales pipeline, contacts, cases, and the staff cartable
- Documents, contracts, quotes, invoices, installments, and payment links
- Consultation booking, service application, and public tracking by code
- Applicant portal links that are hard to guess, and payment links that expire
- Inbox and lead intake from the website form, Telegram, WhatsApp, and a webhook
- Marketing, SEO, knowledge base, reports, and export
- Gemini assistant and skills run only on the server; identity details are masked before a model call
- Outbound messages stay drafts until a staff member approves them
- Admin panel for users, roles, permissions, processes, forms, cartable, and settings
- The app owner stays an administrator and cannot be downgraded
- Invited users are view-only by default; permissions are enforced on the server
- Seed rows are marked as sample data
- An integration stays in demo mode when its key is not set

## Stack

- Next.js 16 (App Router) and React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL when hosted; local runs without `DATABASE_URL` use PGlite
- SQL migrations in `migrations`
- Jalali dates via `jalaali-js`, charts via Recharts, process models via bpmn-js

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. With `DATABASE_URL` empty, the app creates a local database in `.pglite` and applies migrations and sample data on first start.

Local development uses the simulated viewer in `cursor/identity.dev.js`. The default email `dev@example.com` is fictional. Do not put a real person’s identity in that file.

Other commands:

```bash
npm test
npm run build
npm start
```

When `DATABASE_URL` is set, `npm run build` also runs migrations. For a local production build, leave `DATABASE_URL` empty so the local database is not locked by the dev server.

## Environment variables

Names only. Put values in `.env.local` or in the host settings. Do not commit them. `.env.example` contains empty placeholders.

Database:

- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED`

AI:

- `GEMINI_API_KEY`

Payments:

- `ZARINPAL_MERCHANT_ID`
- `IDPAY_API_KEY`

Messaging and intake:

- `TELEGRAM_BOT_TOKEN`
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_APP_SECRET`
- `META_ACCESS_TOKEN`
- `INTAKE_WEBHOOK_TOKEN`
- `KAVENEGAR_API_KEY`
- `SMSIR_API_KEY`

Mollasadra BPMS:

- `OPERATON_BASE_URL`
- `OPERATON_TOKEN`

Google Analytics and Google Ads:

- `GA4_PROPERTY_ID`
- `GA4_CREDENTIALS_JSON`
- `GOOGLE_ADS_DEVELOPER_TOKEN`
- `GOOGLE_ADS_CUSTOMER_ID`
- `GOOGLE_ADS_CLIENT_ID`
- `GOOGLE_ADS_CLIENT_SECRET`
- `GOOGLE_ADS_REFRESH_TOKEN`

The host sets these two on a published app. Local development does not need them:

- `CURSOR_APP_ID`
- `CURSOR_APP_IDENTITY_ISSUER`

## Data and privacy

Sample rows are marked with `is_sample` and are fictional. Do not commit real client data, real phone numbers, or service keys. The public tracking page returns only a first name, stage, status, service, and tracking code.
