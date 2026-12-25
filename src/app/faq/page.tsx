"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PublicShell } from "@/components/ui";

type Faq = { id: string; question: string; answer: string; country: string; sample: boolean };

export default function FaqPage() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ faqs: Faq[] }>("/api/public/site?view=faq").then((data) => setFaqs(data.faqs)).catch((err) => setError(err.message));
  }, []);
  return (
    <PublicShell kicker="میلان ویزا · پرسش‌ها" title="پرسش‌های ثبت‌شده" description="پاسخ‌ها از پایگاه دانش خوانده می‌شود.">
      {error ? <div className="banner">{error}</div> : null}
      {faqs.length === 0 ? <EmptyState title="پرسشی در دانش ثبت نشده" /> : null}
      {faqs.map((item) => (
        <details key={item.id} className="card">
          <summary><strong>{item.question}</strong> <span className="muted">{item.country}</span></summary>
          <p>{item.answer}</p>
          {item.sample ? <span className="sample">نمونه/نیاز به تأیید</span> : null}
        </details>
      ))}
    </PublicShell>
  );
}
