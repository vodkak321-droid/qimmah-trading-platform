import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Tajawal } from "next/font/google";
import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700", "800", "900"],
  display: "swap",
  variable: "--font-tajawal",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "قِمّة | منصة التداول الاحترافية",
  description:
    "منصة تداول عربية بشارتات حقيقية لحظية، دفتر أوامر، إدارة صفقات، تنبيهات أسعار، وقوائم متابعة محفوظة في حسابك.",
  applicationName: "قِمّة",
  keywords: [
    "تداول",
    "منصة تداول",
    "شارت",
    "تحليل فني",
    "بيتكوين",
    "أسهم سعودية",
    "تداول تجريبي",
  ],
};

export const viewport: Viewport = {
  themeColor: "#06080b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${tajawal.variable} ${plexMono.variable}`}>
      <body className="grain min-h-screen bg-ink-950 font-sans text-mist-200 antialiased">
        {children}
      </body>
    </html>
  );
}
