export default function PrivacyPage() {
  const sections = [
    {
      title: "۱. دامنه سامانه",
      body: "این سامانه برای کارکنان میلان ویزا است و ورود با حساب Grok Bot انجام می‌شود. متقاضی از صفحه‌های عمومی درخواست، رزرو، پیگیری و پرتال استفاده می‌کند.",
    },
    {
      title: "۲. حریم خصوصی و مدارک",
      body: "مدارک ویزا معمولاً شامل شماره پاسپورت، کد ملی، گردش حساب و اطلاعات خانوادگی است. این اطلاعات برای پیگیری پرونده نگه داشته می‌شود و برای فروش به شخص ثالث استفاده نمی‌شود.",
    },
    {
      title: "۳. پیش‌نویس هوش مصنوعی",
      body: "وقتی پیش‌نویس هوش مصنوعی ساخته می‌شود، متن و تصویر به سرورهای Google Gemini می‌رود. پیش از ارسال، رضایت آگاهانه متقاضی ثبت می‌شود و در صورت امکان نام، شماره پاسپورت، کد ملی و حساب پوشانده می‌شود.",
    },
    {
      title: "۴. ارسال پیام و نتیجه پرونده",
      body: "ارسال پیام به متقاضی همیشه با کارشناس است. سامانه لینک واتس‌اپ آماده می‌کند و خودش پیام نمی‌فرستد. هیچ خروجی صدور ویزا را تضمین نمی‌کند؛ تصمیم نهایی با سفارت است.",
    },
    {
      title: "۵. کلیدها و پیگیری عمومی",
      body: "کلید Gemini فقط روی سرور خوانده می‌شود و در مرورگر قرار نمی‌گیرد. پیگیری عمومی فقط نام کوچک و مرحله پرونده را نشان می‌دهد.",
    },
  ];
  return (
    <div className="grid" style={{ gap: 24, maxWidth: 920, margin: "0 auto" }}>
      <div style={{ textAlign: "center" }}>
        <span className="pill info">شفافیت و امنیت اطلاعات</span>
        <h1 style={{ margin: "12px 0 8px" }}>قوانین، مقررات و حریم خصوصی</h1>
        <p className="muted">متن زیر قواعد همین سامانه است و جایگزین نظر حقوقی یا تصمیم سفارت نیست.</p>
      </div>
      <div className="card" style={{ borderRadius: 24, padding: 32, display: "grid", gap: 28 }}>
        {sections.map((section) => (
          <section key={section.title} style={{ display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, fontSize: 18 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--brand)" }} />
              {section.title}
            </h2>
            <p className="muted" style={{ margin: 0, lineHeight: 1.9 }}>{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
