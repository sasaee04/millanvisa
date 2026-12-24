"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { faWord, formatJalali } from "@/lib/format";

type Task = { id: string; title: string; status: string; due_at: string | null; lead_name: string | null; assignee_name: string | null; is_sample: boolean };

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");
  async function load() {
    const data = await api<{ tasks: Task[] }>("/api/os?view=crm");
    setTasks(data.tasks);
  }
  useEffect(() => { load().catch(() => undefined); }, []);
  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const key = task.due_at ? formatJalali(task.due_at) : "بدون موعد";
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return [...map.entries()];
  }, [tasks]);
  return (
    <div className="grid">
      <div className="topbar">
        <div>
          <h1>وظایف و تقویم</h1>
          <p className="muted">یادآورها با تاریخ جلالی.</p>
        </div>
        <div className="chips">
          <button className={`chip ${view === "list" ? "on" : ""}`} onClick={() => setView("list")}>فهرست</button>
          <button className={`chip ${view === "calendar" ? "on" : ""}`} onClick={() => setView("calendar")}>تقویم</button>
        </div>
      </div>
      <div className="card" style={{ display: "flex", gap: 8 }}>
        <input className="search" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="وظیفه جدید" />
        <button className="btn" onClick={async () => { if (!title.trim()) return; await api("/api/tasks", { method: "POST", body: JSON.stringify({ title }) }); setTitle(""); await load(); }}>ثبت</button>
      </div>
      {view === "list" ? (
        <div className="card">
          {tasks.map((task) => (
            <div key={task.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <div>
                <strong>{task.title}</strong> {task.is_sample ? <span className="sample">نمونه</span> : null}
                <div className="muted">{faWord(task.status)} · {formatJalali(task.due_at, true)} · {task.assignee_name ?? "—"}</div>
              </div>
              {task.status === "open" ? <button className="btn secondary" onClick={async () => { await api("/api/tasks", { method: "PATCH", body: JSON.stringify({ id: task.id, status: "done" }) }); await load(); }}>انجام</button> : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid kpis">
          {byDay.map(([day, items]) => (
            <div key={day} className="card">
              <strong>{day}</strong>
              {items.map((task) => <div key={task.id}>{task.title}</div>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
