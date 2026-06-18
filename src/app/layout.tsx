import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SetupBanner } from "@/components/setup-banner";
import { SiteHeader } from "@/components/site-header";
import { isSupabaseConfigured } from "@/lib/supabase/env";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FB Collector",
  description:
    "A collector community for waffles, auctions, direct sales, and the board.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const configured = isSupabaseConfigured();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-stone-50 text-stone-900">
        {!configured ? <SetupBanner /> : null}
        <SiteHeader />
        <main>{children}</main>
      </body>
    </html>
  );
}
