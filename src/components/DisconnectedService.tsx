"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PageHeader } from "@/components/ui";

export function DisconnectedService({
  title,
  description,
  module,
  geminiHint,
}: {
  title: string;
  description: string;
  module: string;
  geminiHint?: string;
}) {
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ text: string }>("/api/site", {
        method: "POST",
        body: JSON.stringify({ kind: "gemini-draft", module, prompt }),
      });
      setDraft(result.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "پیش‌نویس ساخته نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <PageHeader title={title} description={description} />
      <div className="hero">
        <span className="pill" style={{ background: "rgba(255,255,255,.12)", color: "#e0e7ff" }}>سرویس بیرونی وصل نیست</span>
        <h2 style={{ margin: 0 }}>{title}</h2>
        <p>تا اتصال سرویس مربوط، نتیجه زنده یا درصد ساختگی نمایش داده نمی‌شود.</p>
      </div>
      <EmptyState title="این خدمت به سامانه بیرونی وصل نیست" hint="تا اتصال سرویس مربوط، نتیجه‌ای از منبع خارجی نمایش داده نمی‌شود." />
      {geminiHint ? (
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ marginTop: 0 }}>پیش‌نویس داخلی با دستیار</h3>
          <p className="muted">{geminiHint}</p>
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="موضوع را بنویسید. اطلاعات شخصی را وارد نکنید." />
          <button className="btn" style={{ marginTop: 8 }} disabled={busy || !prompt.trim()} onClick={ask}>ساخت پیش‌نویس</button>
          {error ? <p className="field-error">{error}</p> : null}
          {draft ? <div className="ai-out" style={{ marginTop: 12 }}>{draft}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
