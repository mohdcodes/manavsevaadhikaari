import type { Metadata, Viewport } from "next";
import { Mukta, Noto_Serif_Devanagari } from "next/font/google";
import { SITE_NAME, SITE_NAME_EN, SITE_URL } from "@/lib/env";
import "./globals.css";

const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-mukta",
  display: "swap",
});

const serif = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["600", "700", "800"],
  variable: "--font-noto-serif-dev",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | ${SITE_NAME_EN}`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "मानवसेवा अधिकारी (Manav Seva Adhikari) – हिंदी समाचार: देश, प्रदेश, राजनीति, क्राइम, दुर्घटना, त्योहार, मनोरंजन, ज्ञान और अंतरराष्ट्रीय खबरें।",
  applicationName: SITE_NAME,
  keywords: ["मानवसेवा अधिकारी", "Manav Seva Adhikari", "हिंदी समाचार", "Hindi news", "ताज़ा खबरें", "उत्तर प्रदेश समाचार"],
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": `${SITE_URL}/feed.xml` },
  },
  openGraph: {
    type: "website",
    locale: "hi_IN",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | ${SITE_NAME_EN}`,
    images: [{ url: "/og-default-v2.png", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", images: ["/og-default-v2.png"] },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  // Paste the codes Google Search Console / Bing Webmaster Tools give you into .env.local.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "taoeCkvA6nZACaaNWfpfc4LpFhmRPj2I-Z4qczydOE0",
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: "#b4141e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${mukta.variable} ${serif.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
