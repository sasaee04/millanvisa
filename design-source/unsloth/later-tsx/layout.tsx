import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "میلان ویزا | سامانه هوشمند مهاجرت و سفر",
  description: "سامانه هوشمند اخذ ویزا، دوقلوی دیجیتال و مشاوره مهاجرت با هوش مصنوعی",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500 selection:text-white font-sans">
        {children}
      </body>
    </html>
  );
}
