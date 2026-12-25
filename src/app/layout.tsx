import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { ServerGate } from "@/components/ServerGate";
import { OsChrome } from "@/components/OsChrome";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "میلان ویزا",
  description: "پرتال عمومی میلان ویزا برای ارزیابی، ثبت درخواست و پیگیری پرونده",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "میلان ویزا" },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

const THEME_BOOT = `try{var t=localStorage.getItem("mv-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <PwaRegister />
        <ServerGate>
          <AppShell>
            <OsChrome />
            {children}
          </AppShell>
        </ServerGate>
      </body>
    </html>
  );
}
