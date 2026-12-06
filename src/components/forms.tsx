"use client";
import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, PiggyBank, ShieldCheck } from "lucide-react";
import { categories, currencies, localDate, type Budget, type FinanceData, type Goal, type Mutation, type Transaction } from "@/lib/finance";
import { Dialog } from "./ui";
import { DatePicker } from "./date-picker";

type Save = (mutation: Mutation) => Promise<boolean>;
export function TransactionForm({ data, initial, onSave, onClose, busy, error }: { data: FinanceData; initial?: Transaction | Transaction["type"]; onSave: Save; onClose: () => void; busy: boolean; error?: string }) {
  const draft = typeof initial === "object" ? initial : undefined;
  const editing = draft?.note ? draft : undefined;
  const [type, setType] = useState<Transaction["type"]>(draft?.type || (typeof initial === "string" ? initial : "expense"));
  const [category, setCategory] = useState(editing?.category || "Food & drinks");
  const [accountId, setAccountId] = useState(draft?.accountId || data.accounts.find(a => a.currency === data.settings.currency)?.id || data.accounts[0]?.id || "");
  const currency = data.accounts.find(a => a.id === accountId)?.currency || data.settings.currency;
  const availableGoals = data.goals.filter(g => g.currency === currency);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const saved = await onSave({ action: "transaction", value: { id: editing?.id || crypto.randomUUID(), type, accountId, amount: Math.round(Number(form.get("amount")) * 100), category: type === "saving" ? "Savings" : category, note: String(form.get("note")).trim(), date: String(form.get("date")), ...(type === "saving" ? { goalId: String(form.get("goal")) } : {}) } });
    if (saved) onClose();
  }
  return <Dialog title={editing ? "Edit transaction" : "A little update to your ledger"} subtitle="Every entry brings the bigger picture into focus." onClose={onClose} error={error}><form onSubmit={submit} className="form-stack">
    <div className="segmented" aria-label="Transaction type">{(["expense", "income", "saving"] as const).map(t => <button type="button" key={t} aria-pressed={type === t} className={type === t ? "selected" : ""} onClick={() => { setType(t); setCategory(t === "income" ? "Salary" : t === "saving" ? "Savings" : "Food & drinks"); }}>{t === "saving" ? "Savings" : t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    <label>{type === "income" ? "Deposit to" : type === "saving" ? "Reserve in" : "Spend from"}<select aria-label="Account" value={accountId} onChange={e => setAccountId(e.target.value)} required>{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name} · {a.currency}</option>)}</select></label>
    <label>Amount ({currency})<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" inputMode="decimal" placeholder="0.00" required defaultValue={editing ? (editing.amount / 100).toFixed(2) : ""} autoFocus className="amount-input" /></label>
    <label>Description<input name="note" maxLength={120} required placeholder={type === "income" ? "e.g. Monthly salary" : type === "saving" ? "e.g. This month’s contribution" : "e.g. Weekly groceries"} defaultValue={editing?.note} /></label>
    <div className="form-row"><DatePicker name="date" label="Date" defaultValue={editing?.date || localDate()} />
      {type === "saving" ? <label>Savings goal<select name="goal" required defaultValue={draft?.goalId || ""}><option value="" disabled>Choose a goal</option>{availableGoals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label> : <label>Category<select value={category} onChange={e => setCategory(e.target.value as typeof category)}>{categories.filter(c => c !== "Savings").map(c => <option key={c}>{c}</option>)}</select></label>}
    </div>
    {type === "saving" && !availableGoals.length && <p className="inline-error">Create a goal in this account’s currency first.</p>}
    <p className="form-hint">Savings stay in the chosen account but are earmarked, reducing money available to spend. Crypto is a manual USD valuation, not a live token price.</p>
    <button type="submit" className="button primary full-width" disabled={busy || !accountId || (type === "saving" && !availableGoals.length)}>{busy ? <LoaderCircle className="spin" size={17} /> : null}{editing ? "Save changes" : "Save transaction"}<ArrowRight size={17} /></button>
  </form></Dialog>;
}
export function GoalForm({ initial, onSave, onClose, busy, currency, error }: { initial?: Goal; onSave: Save; onClose: () => void; busy: boolean; currency: string; error?: string }) {
  const [color, setColor] = useState(initial?.color || "green");
  const [goalCurrency, setGoalCurrency] = useState(initial?.currency || currency);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    if (await onSave({ action: "goal", value: { id: initial?.id || crypto.randomUUID(), name: String(form.get("name")).trim(), target: Math.round(Number(form.get("target")) * 100), currency: goalCurrency as typeof currencies[number], deadline: String(form.get("deadline")), color } })) onClose();
  }
  return <Dialog title={initial ? "Edit savings goal" : "Give your savings a purpose"} subtitle="Big plans start with a small first step." onClose={onClose} error={error}><form className="form-stack" onSubmit={submit}>
    <label>Goal name<input name="name" autoFocus required maxLength={60} placeholder="e.g. Emergency fund" defaultValue={initial?.name} /></label>
    <div className="form-row"><label>Target ({goalCurrency})<input name="target" type="number" min="0.01" max="1000000000" step="0.01" required inputMode="decimal" placeholder="5,000" defaultValue={initial ? initial.target / 100 : ""} /></label><DatePicker name="deadline" label="Target date" defaultValue={initial?.deadline || localDate()} /></div>
    <label>Goal currency<select value={goalCurrency} onChange={e => setGoalCurrency(e.target.value)}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label>
    <fieldset className="color-picker"><legend>Goal color</legend>{(["green", "orange", "purple"] as const).map(c => <label key={c} className={`color-choice ${c}`}><input type="radio" name="color" checked={c === color} onChange={() => setColor(c)} /><span>{c[0].toUpperCase() + c.slice(1)}</span></label>)}</fieldset>
    <button className="button primary full-width" disabled={busy}><PiggyBank size={18} />{busy ? "Saving…" : initial ? "Save goal" : "Create goal"}</button>
  </form></Dialog>;
}
export function BudgetForm({ data, initial, onSave, onClose, busy, error }: { data: FinanceData; initial?: Budget; onSave: Save; onClose: () => void; busy: boolean; error?: string }) {
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    if (await onSave({ action: "budget", value: { id: initial?.id || crypto.randomUUID(), category: String(form.get("category")) as Budget["category"], currency: (initial?.currency || data.settings.currency) as typeof currencies[number], amount: Math.round(Number(form.get("amount")) * 100) } })) onClose();
  }
  return <Dialog title={initial ? "Edit monthly budget" : "Make room for what matters"} subtitle="A monthly spending limit, not a restriction on life." onClose={onClose} error={error}><form className="form-stack" onSubmit={submit}>
    <label>Category<select name="category" defaultValue={initial?.category}>{categories.filter(c => !["Salary", "Freelance", "Investments", "Savings"].includes(c)).map(c => <option key={c}>{c}</option>)}</select></label>
    <label>Monthly limit ({initial?.currency || data.settings.currency})<input type="number" name="amount" min="0.01" max="1000000000" step="0.01" required placeholder="500.00" inputMode="decimal" defaultValue={initial ? initial.amount / 100 : ""} /></label>
    <p className="form-hint">Limits repeat each month. Saving a category you already track replaces its current budget.</p>
    <button className="button primary full-width" disabled={busy}>{busy ? "Saving…" : "Save budget"}</button>
  </form></Dialog>;
}
export function SettingsForm({ data, onSave, busy }: { data: FinanceData; onSave: Save; busy: boolean }) {
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    await onSave({ action: "settings", value: { name: String(form.get("name")).trim(), currency: String(form.get("currency")) as typeof currencies[number] } });
  }
  return <form className="form-stack settings-form" onSubmit={submit}><label>Your name<input name="name" required maxLength={60} defaultValue={data.settings.name} /></label><label>Display currency<select name="currency" defaultValue={data.settings.currency}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label><p className="form-hint">Default currency for reports and new goals/budgets. Existing wallet currencies and records stay unchanged. No exchange-rate conversion is applied.</p><button className="button primary" disabled={busy}>{busy ? "Saving…" : "Save preferences"}</button></form>;
}
export function AuthForm({ configured, onSuccess, onClose, initialMode = "register" }: { configured: boolean; onSuccess: () => Promise<boolean>; onClose: () => void; initialMode?: "login" | "register" }) {
  const [mode, setMode] = useState<"login" | "register">(initialMode); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, mode }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not sign in.");
      if (!(await onSuccess())) throw new Error("Signed in, but your ledger could not load. Close this dialog and retry the connection.");
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Connection failed. Try again."); }
    finally { setBusy(false); }
  }
  return <Dialog title={mode === "register" ? "Your money. Your own space." : "Welcome back to Ledger"} subtitle="Keep your finances in sync across your devices." onClose={onClose}>
    {!configured ? <div className="setup-notice"><ShieldCheck size={28} /><h3>Connect Neon to enable accounts</h3><p>Account storage is not connected yet. The site owner needs to add <code>DATABASE_URL</code> and <code>APP_URL</code> to <code>.env.local</code>, run <code>npm run db:push</code>, then restart the app.</p><button onClick={onClose} className="button primary full-width">Back to welcome</button></div> : <form onSubmit={submit} className="form-stack">
      <div className="segmented"><button type="button" className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setError(""); }}>Create account</button><button type="button" className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button></div>
      {mode === "register" && <label>Your name<input name="name" required maxLength={60} autoComplete="given-name" placeholder="Alex" /></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" /></label>
      <label>Password<input name="password" type="password" minLength={10} maxLength={128} required autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 10 characters" /></label>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <p className="form-hint">Your account starts empty, with no sample transactions. Stay signed in for up to 180 days on this device. Use your own device and sign out on shared devices. Password reset is not available yet; keep your password in a password manager.</p>
      <button className="button primary full-width" disabled={busy}>{busy ? <LoaderCircle size={18} className="spin" /> : null}{mode === "register" ? "Create my account" : "Sign in to Ledger"}<ArrowRight size={18} /></button>
    </form>}
  </Dialog>;
}
