import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: "Ledger · Your everyday money, together",
  description: "A calmer place for your income, expenses, budgets, and savings goals. Your personal finance ledger, at home and on the go.",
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
