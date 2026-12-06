"use client";
import { useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { categories, currencies, lifetimeTotals, money, type Currency, type FinanceData, type HistoricalEntry, type Mutation } from "@/lib/finance";
import { CategoryIcon, Dialog, Empty } from "./ui";

type Props = { data: FinanceData; save: (mutation: Mutation) => Promise<boolean>; busy: boolean; error: string; clearError: () => void };
type Editor = { kind: "entry"; initial?: HistoricalEntry } | { kind: "delete"; entry: HistoricalEntry } | null;
export function Lifetime({ data, save, busy, error, clearError }: Props) {
  const [currency, setCurrency] = useState<Currency>(data.settings.currency);
  const [filter, setFilter] = useState("all");
  const [editor, setEditor] = useState<Editor>(null);
  const summary = lifetimeTotals(data, currency);
  const entries = data.history.filter(e => e.currency === currency && (filter === "all" || e.type === filter));
  const fmt = (value: number) => money(value, currency);
  const open = (value: Editor) => { clearError(); setEditor(value); };
  const close = () => { if (!busy) { setEditor(null); clearError(); } };
  return <section className="lifetime-section">
    <div className="section-heading"><div><h2>Your story, before this ledger.</h2><p>Remember a project, a year, or just a rough total. Exact dates aren’t needed.</p></div><button className="button primary" onClick={() => open({ kind: "entry" })}><Plus size={16} />Add past entry</button></div>
    <div className="panel lifetime-guide"><strong>A memory notebook, not another wallet.</strong><p>Past entries add to lifetime earnings and spending only. They never move account balances, monthly reports, or budgets. Add only amounts missing from your dated transactions. If you later record one there, remove its past entry to avoid double counting.</p><p>Totals are based on what you’ve recorded, not a complete bank history. Estimates stay marked, currencies stay separate, and opening balances, savings, transfers, and loans aren’t earnings or spending.</p></div>
    <div className="filter-bar"><label className="lifetime-currency">Lifetime currency<select value={currency} onChange={e => setCurrency(e.target.value as Currency)}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label><span className="form-hint">All time · all wallets, including those excluded from balance totals</span></div>
    <div className="lifetime-stats">
      <article className="panel"><span className="eyebrow">TOTAL EARNED</span><strong className="positive" data-testid="lifetime-income">{fmt(summary.income)}</strong><small>{fmt(summary.trackedIncome)} dated + {fmt(summary.historicalIncome)} past</small></article>
      <article className="panel"><span className="eyebrow">TOTAL SPENT</span><strong data-testid="lifetime-expense">{fmt(summary.expense)}</strong><small>{fmt(summary.trackedExpense)} dated + {fmt(summary.historicalExpense)} past</small></article>
      <article className="panel"><span className="eyebrow">FREELANCE EARNINGS</span><strong data-testid="lifetime-freelance">{fmt(summary.freelance)}</strong><small>Freelance income, dated + past</small></article>
      <article className="panel"><span className="eyebrow">EARNED MINUS SPENT</span><strong className={summary.net < 0 ? "negative" : ""}>{fmt(summary.net)}</strong><small>Not your current wallet balance</small></article>
    </div>
    {summary.estimatedCount > 0 && <p className="form-hint" role="status">Includes {summary.estimatedCount} estimated past {summary.estimatedCount === 1 ? "entry" : "entries"}. These totals are approximate.</p>}
    <section className="panel"><div className="panel-heading"><div><h2>Your past entries</h2><p>No dates invented. No money moved.</p></div><label className="lifetime-filter">Show entries<select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All entries</option><option value="income">Income</option><option value="expense">Expenses</option></select></label></div>
      {!entries.length ? <Empty title="A little memory goes a long way" text="Add an old freelance project, an approximate year’s earnings, or a past expense. A short description and amount are enough." /> : <div className="lifetime-list">{entries.map(e => <article className="lifetime-row" key={e.id}><CategoryIcon category={e.category} type={e.type} /><div className="lifetime-entry-copy"><h3>{e.description}</h3><p>{e.category} · {e.period || "Date unknown"}{e.estimated ? " · Estimate" : ""}</p></div><strong className={e.type === "income" ? "positive" : ""}>{e.type === "income" ? "+" : "−"}{fmt(e.amount)}</strong><div className="toolbar-actions"><button className="icon-button" aria-label={`Edit past entry ${e.description}`} onClick={() => open({ kind: "entry", initial: e })}><Pencil size={15} /></button><button className="icon-button" aria-label={`Delete past entry ${e.description}`} onClick={() => open({ kind: "delete", entry: e })}><Trash2 size={15} /></button></div></article>)}</div>}
    </section>
    {editor?.kind === "entry" && <PastEntryForm initial={editor.initial} currency={currency} save={save} busy={busy} error={error} onClose={close} />}
    {editor?.kind === "delete" && <Dialog title="Remove this past entry?" subtitle={editor.entry.description} onClose={close} error={error}><p className="form-hint">This removes it from lifetime totals. Your wallets and dated transactions won’t change.</p><button className="button danger full-width" disabled={busy} onClick={async () => { if (await save({ action: "delete", entity: "history", id: editor.entry.id })) close(); }}>Remove past entry</button></Dialog>}
  </section>;
}
function PastEntryForm({ initial, currency, save, busy, error, onClose }: { initial?: HistoricalEntry; currency: Currency; save: Props["save"]; busy: boolean; error: string; onClose: () => void }) {
  const [type, setType] = useState<HistoricalEntry["type"]>(initial?.type || "income");
  const [entryCurrency, setEntryCurrency] = useState<Currency>(initial?.currency || currency);
  const [category, setCategory] = useState<HistoricalEntry["category"]>(initial?.category || "Freelance");
  const options = type === "income" ? ["Freelance", "Salary", "Investments", "Other"] : categories.filter(c => !["Salary", "Freelance", "Investments", "Savings"].includes(c));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    if (await save({ action: "history", value: { id: initial?.id || crypto.randomUUID(), type, amount: Math.round(Number(form.get("amount")) * 100), currency: entryCurrency, category, description: String(form.get("description")).trim(), period: String(form.get("period")).trim(), estimated: form.get("estimated") === "on" } })) onClose();
  }
  return <Dialog title={initial ? "Edit a past entry" : "A little piece of your past"} subtitle="No date or wallet required. One project or a combined amount is fine." onClose={onClose} error={error}><form className="form-stack" onSubmit={submit}>
    <div className="segmented"><button type="button" className={type === "income" ? "selected" : ""} aria-pressed={type === "income"} onClick={() => { setType("income"); setCategory("Freelance"); }}><ArrowDownLeft size={15} />Income</button><button type="button" className={type === "expense" ? "selected" : ""} aria-pressed={type === "expense"} onClick={() => { setType("expense"); setCategory("Other"); }}><ArrowUpRight size={15} />Expense</button></div>
    <label>What was it for?<input name="description" required autoFocus maxLength={120} defaultValue={initial?.description} placeholder="e.g. Old Fiverr projects, logo work for Rafi" /></label>
    <div className="form-row"><label>Amount ({entryCurrency})<input name="amount" type="number" required min="0.01" max="1000000000" step="0.01" defaultValue={initial ? initial.amount / 100 : undefined} placeholder="0.00" /></label><label>Entry currency<select value={entryCurrency} onChange={e => setEntryCurrency(e.target.value as Currency)}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label></div>
    <label>Entry category<select value={category} onChange={e => setCategory(e.target.value as HistoricalEntry["category"])}>{options.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>When, roughly? (optional)<input name="period" maxLength={80} defaultValue={initial?.period} placeholder="e.g. Around 2021, college years, can’t remember" /></label>
    <label className="checkbox-label"><input type="checkbox" name="estimated" defaultChecked={initial?.estimated ?? true} />This amount is an estimate</label>
    <p className="form-hint">Only add earnings or spending not already in Transactions or another past entry. This changes lifetime totals, not your current money.</p>
    <button className="button primary full-width" disabled={busy}>{busy ? "Saving…" : "Save past entry"}</button>
  </form></Dialog>;
}
