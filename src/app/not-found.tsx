import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card">
      <h1>صفحه پیدا نشد</h1>
      <p className="muted">از منو به داشبورد برگردید.</p>
      <Link className="btn" href="/">بازگشت به داشبورد</Link>
    </div>
  );
}
