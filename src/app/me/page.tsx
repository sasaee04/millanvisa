"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { TwinBoard, type TwinView } from "@/components/TwinBoard";

export default function ApplicantHomePage() {
  const [twin, setTwin] = useState<TwinView | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [welcome, setWelcome] = useState(false);

  async function load(ai = false) {
    const data = await api<{ account: { name: string; onboardingDone: boolean }; twin: TwinView }>(`/api/applicant/twin${ai ? "?ai=1" : ""}`);
    setTwin(data.twin);
    setName(data.account.name);
    setWelcome(!data.account.onboardingDone);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="banner">{error}</div>;
  if (!twin) return <p className="muted">در حال خواندن دوقلوی دیجیتال...</p>;

  return (
    <div className="grid">
      {welcome ? (
        <div className="card">
          <h2>خوش آمدید {name}</h2>
          <p>خانه شما مرکز فرماندهی دوقلوی دیجیتال است. از دکمه قدم بعدی کار ناتمام را شروع کنید.</p>
          <button className="btn" onClick={async () => { await api("/api/auth/onboarding", { method: "POST" }); setWelcome(false); }}>متوجه شدم</button>
        </div>
      ) : null}
      {!twin.case && !twin.request ? (
        <div className="card">
          <h2>هنوز پرونده‌ای ندارید</h2>
          <p className="muted">اول درخواست خدمت را ثبت کنید تا دوقلوی دیجیتال از داده واقعی ساخته شود.</p>
          <a className="btn" href="/apply">ثبت درخواست</a>
        </div>
      ) : null}
      <TwinBoard
        twin={twin}
        aiBusy={aiBusy}
        onAskAi={async () => {
          setAiBusy(true);
          try { await load(true); } catch (err) { setError(err instanceof Error ? err.message : "تحلیل نشد"); }
          finally { setAiBusy(false); }
        }}
      />
    </div>
  );
}
