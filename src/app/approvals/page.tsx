"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { ACTION_STATUS_FA, ACTION_TYPE_FA, ACTIVITY_CHANNEL_FA, type AgentActionStatus, type AgentActionType, type CrmActivityChannel } from "@/lib/crm_intelligence";
import { formatJalali, toFaDigits } from "@/lib/format";

type Action = {
  id: string;
  action_type: AgentActionType;
  channel: CrmActivityChannel;
  title: string;
  draft_message: string;
  rationale: string | null;
  status: AgentActionStatus;
  customer_name: string | null;
  created_at: string;
  decided_by: string | null;
  decided_at: string | null;
  execution_note: string | null;
  is_sample: boolean;
};

export default function ApprovalsPage() {
  const [actions, setActions] = useState<Action[]>([]);
  const [filter, setFilter] = useState<"all" | AgentActionStatus>("pending_approval");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function load() {
    const data = await api<{ actions: Action[] }>("/api/agent-actions");
    setActions(data.actions);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  const visible = actions.filter((item) => filter === "all" || item.status === filter);

  async function decide(item: Action, decision: "approve" | "reject") {
    setError("");
    try {
      await api("/api/agent-actions", {
        method: "POST",
        body: JSON.stringify({ id: item.id, decision, draft_message: drafts[item.id] ?? item.draft_message }),
      });
      setNote(decision === "approve" ? "اقدام تأیید و ثبت شد. ارسال پیام همچنان پس از تأیید انسانی انجام می‌شود." : "پیشنهاد رد شد.");
      window.dispatchEvent(new Event("mv-approvals-changed"));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نشد");
    }
  }

  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>صف تأیید</h1>
          <p className="muted">پیشنهاد دستیار و اتوماسیون تا تأیید کارشناس اجرا یا ارسال نمی‌شود. ردیف‌های نمونه برچسب دارند.</p>
        </div>
      </div>
      {error ? <div className="banner">{error}</div> : null}
      {note ? <div className="banner">{note}</div> : null}
      <div className="chips">
        {([
          ["pending_approval", "در انتظار"],
          ["approved_executed", "اجراشده"],
          ["rejected", "ردشده"],
          ["all", "همه"],
        ] as const).map(([id, label]) => (
          <button key={id} className={`chip ${filter === id ? "on" : ""}`} onClick={() => setFilter(id)}>
            {label} {id === "all" ? toFaDigits(actions.length) : toFaDigits(actions.filter((item) => item.status === id).length)}
          </button>
        ))}
      </div>
      {visible.length === 0 ? <div className="card muted">پیشنهادی در این فیلتر نیست.</div> : null}
      {visible.map((item) => {
        const pending = item.status === "pending_approval";
        const draft = drafts[item.id] ?? item.draft_message;
        return (
          <div key={item.id} className="card grid">
            <div className="topbar">
              <div>
                <strong>{item.title}</strong> {item.is_sample ? <span className="sample">نمونه</span> : null}
                <div className="muted">
                  {ACTION_TYPE_FA[item.action_type]} · {ACTIVITY_CHANNEL_FA[item.channel] ?? item.channel} · {item.customer_name ?? "بدون مخاطب"}
                </div>
              </div>
              <span className="chip">{ACTION_STATUS_FA[item.status]}</span>
            </div>
            {item.rationale ? <p className="muted">{item.rationale}</p> : null}
            {pending ? (
              <textarea rows={3} value={draft} onChange={(e) => setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))} />
            ) : (
              <p>{item.draft_message}</p>
            )}
            {pending ? (
              <div className="action-bar">
                <button className="btn" disabled={!draft.trim()} onClick={() => decide(item, "approve")}>تأیید و اجرا</button>
                <button className="btn secondary" onClick={() => decide(item, "reject")}>رد پیشنهاد</button>
              </div>
            ) : (
              <p className="muted">{item.execution_note} {item.decided_by ? `· ${item.decided_by} · ${formatJalali(item.decided_at, true)}` : ""}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
