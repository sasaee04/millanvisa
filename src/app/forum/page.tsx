"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";

type Thread = { id: string; title: string; body: string; author_name: string | null; created_at: string };

export default function ForumPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [posts, setPosts] = useState<{ id: string; body: string; author_name: string | null }[]>([]);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const data = await api<{ threads: Thread[] }>("/api/site?view=forum");
    setThreads(data.threads);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  return (
    <div>
      <PageHeader title="انجمن داخلی" description="موضوع‌ها فقط برای کارکنان واردشده ذخیره می‌شود." />
      {error ? <div className="banner">{error}</div> : null}
      <div className="card grid">
        <input className="search" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان" />
        <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="متن" />
        <button className="btn" disabled={!title.trim() || !body.trim()} onClick={async () => {
          await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "thread", title, body }) });
          setTitle(""); setBody("");
          await load();
        }}>ثبت موضوع</button>
      </div>
      {threads.length === 0 ? <EmptyState title="موضوعی ثبت نشده" /> : null}
      {threads.map((thread) => (
        <div key={thread.id} className="card" style={{ marginTop: 8 }}>
          <button className="btn secondary" onClick={async () => {
            setOpen(thread.id);
            const data = await api<{ posts: typeof posts }>(`/api/site?view=thread&id=${thread.id}`);
            setPosts(data.posts);
          }}>{thread.title}</button>
          <p>{thread.body}</p>
          <div className="muted">{thread.author_name} · {formatJalali(thread.created_at)}</div>
          {open === thread.id ? (
            <div className="grid">
              {posts.map((post) => <p key={post.id}><strong>{post.author_name}</strong> {post.body}</p>)}
              <textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} />
              <button className="btn" disabled={!reply.trim()} onClick={async () => {
                await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "forum-reply", thread_id: thread.id, body: reply }) });
                setReply("");
                const data = await api<{ posts: typeof posts }>(`/api/site?view=thread&id=${thread.id}`);
                setPosts(data.posts);
              }}>پاسخ</button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
