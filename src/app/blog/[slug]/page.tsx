"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatJalali } from "@/lib/format";
import { PublicShell } from "@/components/ui";

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [post, setPost] = useState<{ title: string; body: string; created_at: string; author_name: string | null } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ post: { title: string; body: string; created_at: string; author_name: string | null } }>(`/api/public/site?view=post&slug=${encodeURIComponent(params.slug)}`)
      .then((data) => setPost(data.post))
      .catch((err) => setError(err.message));
  }, [params.slug]);
  return (
    <PublicShell kicker="میلان ویزا · وبلاگ" title={post?.title ?? "مطلب"} description={post ? formatJalali(post.created_at) : "در حال خواندن مطلب"}>
      {error ? <div className="banner">{error}</div> : null}
      {post ? <article className="card" style={{ whiteSpace: "pre-wrap" }}>{post.body}</article> : null}
    </PublicShell>
  );
}
