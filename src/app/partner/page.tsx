"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { EmptyState, PageHeader } from "@/components/ui";

export default function PartnerPage() {
  const [items, setItems] = useState<{ id: string; full_name: string; role: string }[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ items: { id: string; full_name: string; role: string }[] }>("/api/site?view=partners")
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message));
  }, []);
  return (
    <div>
      <PageHeader title="همکاران" description="فهرست از کاربران فعال سامانه است. پرتال جداگانه وکیل بیرونی وصل نیست." />
      {error ? <div className="banner">{error}</div> : null}
      {items.length === 0 ? <EmptyState title="همکار فعالی ثبت نشده" /> : null}
      {items.map((item) => (
        <div key={item.id} className="card" style={{ marginBottom: 8 }}>
          <strong>{item.full_name}</strong>
          <div className="muted">{item.role}</div>
        </div>
      ))}
    </div>
  );
}
