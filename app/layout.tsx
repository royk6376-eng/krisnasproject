import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/supabase";
import { AppProviders } from "@/components/AppProviders";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { DemoBanner } from "@/components/DemoBanner";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BengalAssist — One Platform. Endless Possibilities.",
    template: "%s · BengalAssist",
  },
  description:
    "BengalAssist is one unified platform for India, starting with West Bengal: 21 modules for AI tools, local services, jobs & schemes, skill exchange, scam protection, digital products and community — in Bengali, Hindi and English.",
  applicationName: "BengalAssist",
  keywords: [
    "BengalAssist",
    "West Bengal",
    "India",
    "AI tools",
    "government schemes",
    "scholarships",
    "jobs",
    "local services",
    "SkillSwap",
    "ScamLens",
    "BillBachao",
    "KachraCash",
    "AgainBazar",
    "FormRakshak",
    "LostLink",
    "NeedRadar",
  ],
  authors: [{ name: "Krishna (royk6376-eng)", url: "https://github.com/royk6376-eng" }],
  creator: "royk6376-eng",
  manifest: `${SITE_URL}/manifest.webmanifest`,
  icons: {
    icon: [{ url: `${SITE_URL}/icon.svg`, type: "image/svg+xml" }],
    apple: [{ url: `${SITE_URL}/icon.svg` }],
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "BengalAssist",
    title: "BengalAssist — One Platform. Endless Possibilities.",
    description:
      "21 integrated modules for everyday life: AI tools, local discovery, opportunities, community, safety and smarter decisions. বাংলা, हिंदी, English.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "BengalAssist — One Platform. Endless Possibilities.",
    description: "21 integrated modules for everyday life in India, starting with West Bengal.",
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#080B14",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-base text-ink antialiased">
        <AppProviders>
          <div className="relative flex min-h-screen flex-col">
            <Nav />
            <DemoBanner />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </AppProviders>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
