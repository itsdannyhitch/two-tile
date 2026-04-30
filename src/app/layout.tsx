import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { Toaster } from "@/components/ui/sonner";

const dmSans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Two-Tile · The global daily mirror",
  description:
    "Every day at midnight UTC, one question for every human on Earth. Yes or No. Locked. Watch the world answer.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    title: "Two-Tile · The global daily mirror",
    description:
      "One question. Same day. Every human on Earth. Watch the world light up.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`dark ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full bg-[#050505] font-sans text-zinc-100 [color-scheme:dark]">
        {/* Soft global ambient glow — sits behind everything, gives the page
            an Apple/OpenAI radial-warm-light feel. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute left-1/2 top-[-20%] h-[800px] w-[1200px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(91,140,255,0.18),rgba(120,80,255,0.08)_45%,transparent_75%)] blur-[60px]" />
          <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-[0.035] mix-blend-overlay" />
        </div>
        <SiteHeader />
        {children}
        <Toaster richColors theme="dark" position="top-center" />
      </body>
    </html>
  );
}
