import { Suspense } from "react";
import { AuthScreen } from "@/components/AuthScreen";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card" style={{ margin: 24 }}>در حال آماده‌سازی ورود...</div>}>
      <AuthScreen mode="login" />
    </Suspense>
  );
}
