import { Suspense } from "react";
import { AuthScreen } from "@/components/AuthScreen";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="card" style={{ margin: 24 }}>در حال آماده‌سازی ثبت‌نام...</div>}>
      <AuthScreen mode="register" />
    </Suspense>
  );
}
