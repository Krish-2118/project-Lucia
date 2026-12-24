import type { Metadata, Viewport } from "next";
import { Anton, Barlow_Condensed, Chakra_Petch } from "next/font/google";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const barlow = Barlow_Condensed({
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-barlow",
});
const chakra = Chakra_Petch({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-chakra",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.title, template: `%s | ${siteConfig.edition}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // Titles, descriptions and the image (opengraph-image.jpg) are filled in per page by Next.js. Canonical links are set on each page.
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_IN" },
  twitter: { card: "summary_large_image", site: "@hacknitr" },
  robots: { "max-image-preview": "large" },
  // Google Search Console, "HTML tag" method: the content value (.env.example). Not needed if the domain is verified through DNS.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${anton.variable} ${barlow.variable} ${chakra.variable}`}>
      <body>{children}</body>
    </html>
  );
}
