import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Viralize — One Video, Five Viral Scripts",
  description: "Turn any YouTube video into 5 TikTok-ready scripts in seconds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@300;400;500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
