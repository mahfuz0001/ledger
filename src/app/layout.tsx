import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { publicSiteUrl, siteDescription, siteTitle } from "@/lib/site";
const siteUrl = publicSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl ?? undefined,
  title: { default: siteTitle, template: "%s · Ledger" },
  description: siteDescription,
  ...(siteUrl && { alternates: { canonical: siteUrl.href } }),
  openGraph: { type: "website", locale: "en_US", siteName: "Ledger", title: siteTitle, description: siteDescription, ...(siteUrl && { url: siteUrl.href, images: [{ url: new URL("/social-card.png", siteUrl).href, width: 1200, height: 630, alt: "Ledger — your income, spending, and savings, together" }] }) },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription, ...(siteUrl && { images: [new URL("/social-card.png", siteUrl).href] }) },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  category: "personal finance",
  applicationName: "Ledger",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Ledger" },
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false }
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#265b45", viewportFit: "cover" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
