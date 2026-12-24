"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalali, localizeStageWords } from "@/lib/format";

type Task = { id: string; title: string; stage_id: string | null; status: string; due_at: string | null; full_name: string | null; is_sample: boolean; role_id: string | null; comment: string | null };

export default function CartablePage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string }[]>([]);
  const [history, setHistory] = useState<{ actor: string; action: string; note: string | null; created_at: string }[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [error, setError] = useState("");
  const pathname = usePathname();
  const all = pathname.startsWith("/admin/");

  async function load(id?: string) {
    const data = await api<{ tasks: Task[]; staff: typeof staff; history: typeof history }>(`/api/admin/cartable?scope=${all ? "all" : "mine"}${id ? `&id=${id}` : ""}`);
    setTasks(data.tasks);
    setStaff(data.staff);
    setHistory(data.history);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function act(action: "approve" | "refer" | "return" | "comment") {
    if (!selected) return;
    await api("/api/admin/cartable", { method: "POST", body: JSON.stringify({ id: selected, action, note, assigneeId: assignee }) });
    setNote("");
    await load(selected);
  }

  return (
    <div className="grid">
      <div className="topbar"><div><h1>کارتابل</h1><p className="muted">کارهای ارجاع‌شده بر اساس مرحله و نقش. ارجاع، برگشت برای اصلاح، تأیید و نظر در تاریخچه می‌ماند.</p></div></div>
      {error ? <div className="banner">{error}</div> : null}
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>کار</th><th>مرحله</th><th>وضعیت</th><th>مهلت</th></tr></thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id}>
                <td><button className="btn secondary" onClick={() => { setSelected(task.id); load(task.id).catch((err) => setError(err.message)); }}>{task.title}</button> {task.is_sample ? <span className="sample">نمونه</span> : null}<div className="muted">{task.full_name}</div></td>
                <td>{localizeStageWords(task.stage_id ?? "")}</td>
                <td>{faWord(task.status)}</td>
                <td>{formatJalali(task.due_at, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected ? <div className="card grid">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="نظر یا دلیل برگشت" />
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">گیرنده ارجاع</option>
          {staff.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}
        </select>
        <div className="action-bar">
          <button className="btn" onClick={() => act("approve")}>تأیید</button>
          <button className="btn secondary" onClick={() => act("return")}>برگشت برای اصلاح</button>
          <button className="btn secondary" onClick={() => act("refer")}>ارجاع</button>
          <button className="btn secondary" onClick={() => act("comment")}>ثبت نظر</button>
        </div>
        <h3>تاریخچه</h3>
        {history.map((item, index) => <div key={index} className="muted">{item.actor} · {({ created: "ایجاد", approve: "تأیید", refer: "ارجاع", return: "برگشت", comment: "نظر" } as Record<string, string>)[item.action] ?? item.action} · {item.note ?? ""} · {formatJalali(item.created_at, true)}</div>)}
      </div> : null}
    </div>
  );
}
