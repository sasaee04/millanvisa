"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";

export default function IntakePage() {
  const [logs, setLogs] = useState<{ id: string; channel: string; status: string; created_at: string }[]>([]);
  const [csv, setCsv] = useState("full_name,phone,source,utm_source,utm_campaign\nنمونه ورودی,09120001122,form,website,brand");
  const snippet = `<form action="https://milan-visa.apps.grok.bot/api/intake/webhook" method="post">
  <input name="full_name" placeholder="نام" />
  <input name="phone" placeholder="تلفن" />
  <input type="hidden" name="utm_source" value="website" />
</form>`;
  useEffect(() => {
    api<{ logs: typeof logs }>("/api/os?view=intake").then((data) => setLogs(data.logs)).catch(() => undefined);
  }, []);
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>جذب سرنخ</h1>
          <p className="muted">فرم سایت، وب‌هوک، تلگرام و CSV. منبع و UTM روی هر سرنخ می‌ماند.</p>
        </div>
      </div>
      <div className="banner">اپ فعلاً خصوصی است. فرم سایت، وب‌هوک، ربات تلگرام و صفحه متقاضی تا وقتی اپ عمومی نشود از بیرون به آن نمی‌رسند. داخل همین میز کار می‌توانید آن‌ها را آزمایش کنید.</div>
      <div className="card">
        <h3>قطعه فرم سایت</h3>
        <textarea readOnly rows={6} value={snippet} />
        <p className="muted">وب‌هوک باید سربرگ x-milan-token را با مقدار INTAKE_WEBHOOK_TOKEN بفرستد.</p>
      </div>
      <div className="card">
        <h3>ورود CSV</h3>
        <textarea rows={5} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <button className="btn" onClick={async () => { await api("/api/import", { method: "POST", body: JSON.stringify({ csv }) }); }}>ورود سرنخ‌ها</button>
      </div>
      <div className="card">
        <h3>ربات تلگرام</h3>
        <p className="muted">اگر TELEGRAM_BOT_TOKEN تنظیم باشد، پیام‌های ربات خوانده می‌شود. در غیر این صورت حالت نمایشی است.</p>
        <button className="btn" onClick={async () => { const result = await api<{ note: string; created: string[] }>("/api/intake/telegram?poll=1", { method: "POST" }); alert(result.note); }}>خواندن پیام‌های ربات</button>
      </div>
      <div className="card">
        <h3>گزارش جذب</h3>
        {logs.map((log) => <div key={log.id}>{log.channel} · {log.status} · {formatJalali(log.created_at, true)}</div>)}
      </div>
    </div>
  );
}
