"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { EmptyState, PublicShell } from "@/components/ui";

type Post = { id: string; slug: string; title: string; body: string; created_at: string; is_sample: boolean };

export default function BlogPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [staff, setStaff] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ posts: Post[] }>("/api/public/site?view=blog");
    setPosts(data.posts);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    api<{ signedIn: boolean; kind: string }>("/api/auth/session").then((session) => setStaff(session.signedIn && session.kind === "staff")).catch(() => setStaff(false));
  }, []);

  return (
    <PublicShell kicker="میلان ویزا · وبلاگ" title="مطالب مهاجرت" description="فقط مطالبی که در سامانه منتشر شده‌اند اینجا دیده می‌شوند.">
      {error ? <div className="banner">{error}</div> : null}
      {staff ? (
        <div className="card grid">
          <strong>انتشار مطلب</strong>
          <input className="search" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان" />
          <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="متن" />
          <button className="btn" disabled={!title.trim() || !body.trim()} onClick={async () => {
            await api("/api/site", { method: "POST", body: JSON.stringify({ kind: "post", title, body }) });
            setTitle("");
            setBody("");
            await load();
          }}>انتشار</button>
        </div>
      ) : null}
      {posts.length === 0 ? <EmptyState title="هنوز مطلبی منتشر نشده" hint="پس از انتشار، مقاله‌ها در همین صفحه می‌آیند." /> : null}
      {posts.map((post) => (
        <Link key={post.id} href={`/blog/${post.slug}`} className="card">
          <strong>{post.title}</strong>
          <div className="muted">{formatJalali(post.created_at)}</div>
          {post.is_sample ? <span className="sample">نمونه</span> : null}
        </Link>
      ))}
    </PublicShell>
  );
}
