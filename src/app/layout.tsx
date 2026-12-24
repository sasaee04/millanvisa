import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { OsChrome } from "@/components/OsChrome";

export const metadata: Metadata = {
  title: "میز کار میلان ویزا",
  description: "سامانه داخلی مسیر سرنخ تا مشتری برای کارشناسان میلان ویزا",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <AppShell>
          <OsChrome />
          {children}
        </AppShell>
      </body>
    </html>
  );
}
