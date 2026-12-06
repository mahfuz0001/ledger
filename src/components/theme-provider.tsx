"use client";
import { ThemeProvider as Provider, useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
export function ThemeProvider({ children }: { children: ReactNode }) { return <Provider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>{children}</Provider>; }
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return <button className="icon-button theme-toggle" aria-label="Toggle dark mode" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}><Moon className="theme-moon" size={18} /><Sun className="theme-sun" size={18} /></button>;
}
export function ThemeSettings() {
  const { theme, setTheme } = useTheme();
  return <div className="segmented" aria-label="Appearance">{["light", "dark", "system"].map(t => <button type="button" key={t} aria-pressed={theme === t} className={theme === t ? "selected" : ""} onClick={() => setTheme(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>;
}
