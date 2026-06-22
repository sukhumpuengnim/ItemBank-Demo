import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "O-NET AI — ระบบออกข้อสอบ ป.6",
  description: "ระบบสาธิตสร้างข้อสอบ O-NET ป.6 ด้วย DeepSeek",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
