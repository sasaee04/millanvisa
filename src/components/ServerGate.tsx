import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sessionAccount } from "@/lib/app_session";
import { isApplicantPath, isPublicPath } from "@/lib/routes";

export async function ServerGate({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-mv-path") ?? "";
  if (!path || isPublicPath(path) || path.startsWith("/api/")) return children;
  const token = (await cookies()).get("mv_session")?.value ?? "";
  if (!token) redirect(`/api/auth/bridge?next=${encodeURIComponent(path)}`);
  const account = await sessionAccount(new Request("http://localhost/", { headers: { cookie: `mv_session=${token}` } }));
  if (!account) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (account.kind === "applicant" && !isApplicantPath(path)) {
    return (
      <div className="card" style={{ margin: 24 }}>
        <h1>این بخش فقط برای کارکنان است</h1>
        <p className="muted">حساب متقاضی به صفحه‌های داخلی دسترسی ندارد.</p>
        <a className="btn" href="/me">بازگشت به پرونده من</a>
      </div>
    );
  }
  if (account.kind === "staff" && isApplicantPath(path)) redirect("/crm");
  return children;
}
