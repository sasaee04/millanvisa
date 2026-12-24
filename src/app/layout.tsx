import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { OsChrome } from "@/components/OsChrome";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "میز کار میلان ویزا",
  description: "سامانه داخلی مسیر سرنخ تا مشتری برای کارشناسان میلان ویزا",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "میلان ویزا" },
};

export const viewport: Viewport = {
  themeColor: "#702838",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <PwaRegister />
        <AppShell>
          <OsChrome />
          {children}
        </AppShell>
      </body>
    </html>
  );
}
