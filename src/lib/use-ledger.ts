"use client";
import { useCallback, useEffect, useState } from "react";
import { mutationSchema, normalizeData, type FinanceData, type Mutation } from "./finance";

export function useLedger() {
  const [data, setData] = useState<FinanceData | null>(null);
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [configured, setConfigured] = useState(false);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError(""); setData(null);
    try {
      const response = await fetch("/api/auth", { cache: "no-store" });
      const session = await response.json();
      if (!response.ok) throw new Error(session.error || "Could not check your account.");
      setConfigured(session.configured); setUser(session.user);
      if (session.user) {
        const res = await fetch("/api/data", { cache: "no-store" }); const result = await res.json();
        if (res.status === 401) { setUser(null); setVersion(0); return true; }
        if (!res.ok) throw new Error(result.error || "Could not load your ledger.");
        setData(normalizeData(result.data)); setVersion(result.version);
      } else { setData(null); setVersion(0); }
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load Ledger."); return false; }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => { void load(); setOnline(navigator.onLine); });
    const status = () => setOnline(navigator.onLine);
    window.addEventListener("online", status); window.addEventListener("offline", status);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { cancelAnimationFrame(frame); window.removeEventListener("online", status); window.removeEventListener("offline", status); };
  }, [load]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 4500); return () => clearTimeout(timer); }, [notice]);
  async function save(mutation: Mutation) {
    if (!data || !user || busy) return false;
    const validated = mutationSchema.safeParse(mutation);
    if (!validated.success) { setError(validated.error.issues[0]?.message || "Check your entries."); return false; }
    setBusy(true); setError("");
    try {
      if (!navigator.onLine) throw new Error("You’re offline. Reconnect before saving to your account.");
      const response = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mutation: validated.data, version }) });
      const result = await response.json();
      if (response.status === 401) {
        setData(null); setUser(null); setVersion(0); setNotice("Your session ended. Sign in again to save changes."); return false;
      }
      if (!response.ok) throw new Error(result.error || "Could not save your ledger.");
      setData(normalizeData(result.data)); setVersion(result.version);
      setNotice(mutation.action === "delete" ? "Removed from your ledger." : "Saved to your ledger."); return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save. Please retry."); return false; }
    finally { setBusy(false); }
  }
  async function logout() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth", { method: "DELETE" }); const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign out.");
      setData(null); setUser(null); setVersion(0); setNotice("You’re signed out. Your ledger is safely saved to your account.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign out."); }
    finally { setBusy(false); }
  }
  return { data, user, configured, busy, error, setError, notice, setNotice, online, loading, load, save, logout };
}
