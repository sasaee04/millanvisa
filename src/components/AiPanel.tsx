"use client";

import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { api } from "@/lib/client";
import { SKILLS, type SkillId } from "@/lib/catalog";
import { waLink } from "@/lib/format";

export function AiPanel({
  skills,
  leadId,
  caseId,
  phone,
  extraDefault,
  consent,
}: {
  skills: SkillId[];
  leadId?: string;
  caseId?: string;
  phone?: string | null;
  extraDefault?: string;
  consent?: boolean;
}) {
  const [active, setActive] = useState<SkillId | null>(null);
  const [text, setText] = useState("");
  const [extra, setExtra] = useState(extraDefault ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function run(skill: SkillId) {
    setActive(skill);
    setBusy(true);
    setError("");
    try {
      const result = await api<{ text: string }>("/api/ai/skill", {
        method: "POST",
        body: JSON.stringify({ skill, leadId, caseId, extra }),
      });
      setText(result.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "پیش‌نویس ساخته نشد");
    } finally {
      setBusy(false);
    }
  }

  const wa = waLink(phone, text);

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>پیش‌نویس هوش مصنوعی</h3>
      <p className="muted">خروجی پیش‌نویس است و باید توسط کارشناس بازبینی شود. ارسال خودکار انجام نمی‌شود.</p>
      <p className="muted">پیش از ارسال به هوش مصنوعی، شماره تلفن، ایمیل، شماره پاسپورت یا کد ملی و نشانی دقیق پوشانده می‌شود.</p>
      {skills.includes("document-review") && !consent ? (
        <div className="banner">برای بررسی مدارک، ابتدا رضایت ارسال مدارک به هوش مصنوعی را ثبت کنید.</div>
      ) : null}
      <label className="field">
        توضیح اضافه در صورت نیاز
        <textarea rows={2} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="مثلاً متن اعتراض متقاضی یا زمان‌های مشاوره" />
      </label>
      <div className="action-bar" style={{ marginTop: 12 }}>
        {skills.map((id) => {
          const skill = SKILLS.find((s) => s.id === id);
          return (
            <button key={id} className="btn ghost" disabled={busy} onClick={() => run(id)}>
              {skill?.label}
            </button>
          );
        })}
      </div>
      {busy ? <p className="muted">در حال تهیه پیش‌نویس...</p> : null}
      {error ? <p style={{ color: "var(--hot)" }}>{error}</p> : null}
      {text ? (
        <div style={{ marginTop: 12 }}>
          <textarea className="ai-out" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button
              className="btn secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              <Copy size={16} /> {copied ? "کپی شد" : "کپی"}
            </button>
            {wa ? (
              <a className="btn" href={wa} target="_blank" rel="noreferrer">
                <MessageCircle size={16} /> ارسال به واتس‌اپ
              </a>
            ) : null}
            <button
              className="btn secondary"
              onClick={() =>
                api("/api/ai/save", {
                  method: "POST",
                  body: JSON.stringify({ skill: active, text, leadId, caseId }),
                })
              }
            >
              ذخیره در پرونده
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
