import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://tokentrim.meterline.dev";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenTrim by Meterline — Free LLM Cost Optimizer",
  description:
    "Audit your LLM API spend in 60 seconds. Compare models across 6 providers, prompt caching, batch pricing, and smart routing without double-counting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-950 text-slate-100 font-sans selection:bg-teal-500/30 selection:text-teal-100">
        {children}
      </body>
    </html>
  );
}
