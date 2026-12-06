import { z } from "zod";

export const categories = ["Food & drinks", "Shopping", "Transport", "Housing", "Health", "Entertainment", "Education", "Travel", "Bills", "Other", "Salary", "Freelance", "Investments", "Savings"] as const;
export const currencies = ["BDT", "USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;
export const accountTypes = ["Bank", "bKash", "Nagad", "Crypto", "Cash", "Vintage cash", "Other"] as const;
export type Category = typeof categories[number];
export type Currency = typeof currencies[number];
export type Account = { id: string; name: string; type: typeof accountTypes[number]; currency: Currency; openingBalance: number; includeInTotal: boolean };
export type Transaction = { id: string; type: "income" | "expense" | "saving"; amount: number; category: Category; note: string; date: string; accountId: string; goalId?: string };
export type Goal = { id: string; name: string; target: number; deadline: string; color: "green" | "orange" | "purple"; currency: Currency };
export type Budget = { id: string; category: Category; amount: number; currency: Currency };
export type Settings = { name: string; currency: Currency };
export type Debt = { id: string; direction: "borrowed" | "lent"; person: string; note: string; amount: number; accountId: string; date: string; dueDate?: string; affectsBalance: boolean };
export type Repayment = { id: string; debtId: string; accountId: string; amount: number; date: string };
export type Transfer = { id: string; fromId: string; toId: string; amount: number; receivedAmount: number; date: string; note: string };
export type HistoricalEntry = { id: string; type: "income" | "expense"; amount: number; currency: Currency; category: Category; description: string; period: string; estimated: boolean };
export type FinanceData = { history: HistoricalEntry[]; transactions: Transaction[]; goals: Goal[]; budgets: Budget[]; settings: Settings; accounts: Account[]; debts: Debt[]; repayments: Repayment[]; transfers: Transfer[] };
const validDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Enter a valid date");
const amount = z.number().int().positive().max(100_000_000_000);
export const transactionSchema = z.object({
  id: z.uuid(), type: z.enum(["income", "expense", "saving"]), amount, category: z.enum(categories),
  note: z.string().trim().min(1).max(120), date: validDate, accountId: z.uuid(), goalId: z.uuid().optional()
}).refine(t => t.type !== "saving" || !!t.goalId, { message: "Choose a savings goal" });
export const goalSchema = z.object({ id: z.uuid(), name: z.string().trim().min(1).max(60), target: amount, deadline: validDate, color: z.enum(["green", "orange", "purple"]), currency: z.enum(currencies) });
export const budgetSchema = z.object({ id: z.uuid(), category: z.enum(categories), amount, currency: z.enum(currencies) });
export const settingsSchema = z.object({ name: z.string().trim().min(1).max(60), currency: z.enum(currencies) });
export const accountSchema = z.object({ id: z.uuid(), name: z.string().trim().min(1).max(60), type: z.enum(accountTypes), currency: z.enum(currencies), openingBalance: z.number().int().min(-100_000_000_000).max(100_000_000_000), includeInTotal: z.boolean().default(true) });
export const debtSchema = z.object({ id: z.uuid(), direction: z.enum(["borrowed", "lent"]), person: z.string().trim().min(1).max(80), note: z.string().trim().max(160), amount, accountId: z.uuid(), date: validDate, dueDate: validDate.optional(), affectsBalance: z.boolean() });
export const repaymentSchema = z.object({ id: z.uuid(), debtId: z.uuid(), accountId: z.uuid(), amount, date: validDate });
export const transferSchema = z.object({ id: z.uuid(), fromId: z.uuid(), toId: z.uuid(), amount, receivedAmount: amount, date: validDate, note: z.string().trim().max(120) });
export const historicalEntrySchema = z.object({ id: z.uuid(), type: z.enum(["income", "expense"]), amount, currency: z.enum(currencies), category: z.enum(categories), description: z.string().trim().min(1).max(120), period: z.string().trim().max(80), estimated: z.boolean() }).refine(v => v.type === "income" ? ["Freelance", "Salary", "Investments", "Other"].includes(v.category) : !["Freelance", "Salary", "Investments", "Savings"].includes(v.category), "Choose a category that matches this entry.");
export const mutationSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("history"), value: historicalEntrySchema }),
  z.object({ action: z.literal("transaction"), value: transactionSchema }),
  z.object({ action: z.literal("goal"), value: goalSchema }),
  z.object({ action: z.literal("budget"), value: budgetSchema }),
  z.object({ action: z.literal("settings"), value: settingsSchema }),
  z.object({ action: z.literal("account"), value: accountSchema }),
  z.object({ action: z.literal("debt"), value: debtSchema }),
  z.object({ action: z.literal("repayment"), value: repaymentSchema }),
  z.object({ action: z.literal("transfer"), value: transferSchema }),
  z.object({ action: z.literal("delete"), entity: z.enum(["transactions", "goals", "budgets", "accounts", "debts", "repayments", "transfers", "history"]), id: z.uuid() })
]);
export type Mutation = z.infer<typeof mutationSchema>;
export const defaultAccountId = "00000000-0000-4000-8000-000000000001";
/** Add missing fields to v1 ledgers without reinterpreting their existing currency or amounts. */
export function normalizeData(data: FinanceData): FinanceData {
  const currency = data.settings.currency || "BDT";
  const accounts = (data.accounts ?? [{ id: defaultAccountId, name: "Cash", type: "Cash" as const, currency, openingBalance: 0 }]).map(a => ({ ...a, includeInTotal: a.includeInTotal ?? true }));
  return { ...data, history: data.history ?? [], accounts, debts: data.debts ?? [], repayments: data.repayments ?? [], transfers: data.transfers ?? [],
    transactions: data.transactions.map(t => ({ ...t, accountId: t.accountId || defaultAccountId })),
    goals: data.goals.map(g => ({ ...g, currency: g.currency || currency })), budgets: data.budgets.map(b => ({ ...b, currency: b.currency || currency })) };
}
export function money(cents: number, currency = "BDT", compact = false) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: compact ? 0 : 2, minimumFractionDigits: compact ? 0 : 2 }).format(cents / 100);
}
export function localDate(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
export function monthKey(date = new Date()) { return localDate(date).slice(0, 7); }
export function totals(transactions: Transaction[]) {
  const income = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const expense = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  const savings = transactions.filter(t => t.type === "saving").reduce((sum, t) => sum + t.amount, 0);
  return { income, expense, savings, balance: income - expense - savings };
}
/** Lifetime activity includes all wallets, regardless of their balance-inclusion setting. */
export function lifetimeTotals(data: FinanceData, currency: string) {
  const history = data.history.filter(entry => entry.currency === currency);
  const tracked = data.transactions.filter(t => transactionCurrency(data, t) === currency);
  const historicalIncome = history.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const historicalExpense = history.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
  const recorded = totals(tracked);
  const income = historicalIncome + recorded.income, expense = historicalExpense + recorded.expense;
  const freelance = [...history, ...tracked].filter(e => e.type === "income" && e.category === "Freelance").reduce((s, e) => s + e.amount, 0);
  return { income, expense, net: income - expense, freelance, historicalIncome, historicalExpense, trackedIncome: recorded.income, trackedExpense: recorded.expense, estimatedCount: history.filter(e => e.estimated).length };
}
export function goalSaved(data: FinanceData, id: string) { return data.transactions.filter(t => t.type === "saving" && t.goalId === id).reduce((sum, t) => sum + t.amount, 0); }
export function debtPaid(data: FinanceData, id: string) { return data.repayments.filter(p => p.debtId === id).reduce((sum, p) => sum + p.amount, 0); }
export function balanceTotals(data: FinanceData, currency: string): { held: number; reserved: number; available: number } {
  const accounts = data.accounts.filter(a => a.currency === currency && a.includeInTotal !== false);
  const held = accounts.reduce((sum, a) => sum + accountBalance(data, a.id), 0);
  const reserved = accounts.reduce((sum, a) => sum + accountReserved(data, a.id), 0);
  return { held, reserved, available: held - reserved };
}
export function accountReserved(data: FinanceData, id: string) { return totals(data.transactions.filter(t => t.accountId === id)).savings; }
/** Savings earmark money in its wallet; they do not pretend it left the bank. */
export function accountBalance(data: FinanceData, id: string) {
  const account = data.accounts.find(a => a.id === id); if (!account) return 0;
  const t = totals(data.transactions.filter(t => t.accountId === id));
  const principal = data.debts.filter(d => d.accountId === id && d.affectsBalance).reduce((s, d) => s + (d.direction === "borrowed" ? d.amount : -d.amount), 0);
  const paid = data.repayments.filter(p => p.accountId === id).reduce((s, p) => s + (data.debts.find(d => d.id === p.debtId)?.direction === "lent" ? p.amount : -p.amount), 0);
  const transfers = data.transfers.reduce((s, t) => s + (t.toId === id ? t.receivedAmount : 0) - (t.fromId === id ? t.amount : 0), 0);
  return account.openingBalance + t.income - t.expense + principal + paid + transfers;
}
export function transactionCurrency(data: FinanceData, t: Transaction) { return data.accounts.find(a => a.id === t.accountId)?.currency || data.settings.currency; }
export function applyMutation(input: FinanceData, mutation: Mutation): FinanceData {
  const data = normalizeData(input);
  const account = (id: string) => { const a = data.accounts.find(a => a.id === id); if (!a) throw new Error("Account not found. Choose an existing wallet."); return a; };
  const replace = <T extends { id: string }>(items: T[], value: T) => [value, ...items.filter(i => i.id !== value.id)];
  if (mutation.action === "history") return { ...data, history: replace(data.history, mutation.value) };
  if (mutation.action === "settings") return { ...data, settings: mutation.value };
  if (mutation.action === "delete") {
    const { entity, id } = mutation;
    if (entity === "goals" && data.transactions.some(t => t.goalId === id)) throw new Error("Remove this goal’s contributions before deleting the goal.");
    if (entity === "accounts" && (data.transactions.some(t => t.accountId === id) || data.debts.some(d => d.accountId === id) || data.repayments.some(p => p.accountId === id) || data.transfers.some(t => t.fromId === id || t.toId === id))) throw new Error("This account has linked records. Remove or move them before deleting it.");
    if (entity === "debts") return { ...data, debts: data.debts.filter(d => d.id !== id), repayments: data.repayments.filter(p => p.debtId !== id) };
    return { ...data, [entity]: data[entity].filter(item => item.id !== id) };
  }
  if (mutation.action === "transaction") {
    const a = account(mutation.value.accountId);
    if (mutation.value.type === "saving") {
      const goal = data.goals.find(g => g.id === mutation.value.goalId);
      if (!goal) throw new Error("Savings goal not found.");
      if (goal.currency !== a.currency) throw new Error("The savings goal and account must use the same currency.");
    }
    return { ...data, transactions: replace(data.transactions, mutation.value) };
  }
  if (mutation.action === "goal") {
    if (data.transactions.some(t => t.goalId === mutation.value.id && transactionCurrency(data, t) !== mutation.value.currency)) throw new Error("A goal with contributions cannot change currency.");
    return { ...data, goals: replace(data.goals, mutation.value) };
  }
  if (mutation.action === "budget") return { ...data, budgets: [mutation.value, ...data.budgets.filter(b => b.id !== mutation.value.id && !(b.category === mutation.value.category && b.currency === mutation.value.currency))] };
  if (mutation.action === "account") {
    const old = data.accounts.find(a => a.id === mutation.value.id);
    if (old && old.currency !== mutation.value.currency && (data.transactions.some(t => t.accountId === old.id) || data.debts.some(d => d.accountId === old.id) || data.repayments.some(p => p.accountId === old.id) || data.transfers.some(t => t.fromId === old.id || t.toId === old.id))) throw new Error("An account with linked records cannot change currency.");
    return { ...data, accounts: replace(data.accounts, mutation.value) };
  }
  if (mutation.action === "debt") {
    const a = account(mutation.value.accountId);
    if (mutation.value.dueDate && mutation.value.dueDate < mutation.value.date) throw new Error("Due date cannot be before the debt date.");
    if (data.repayments.some(p => p.debtId === mutation.value.id && p.date < mutation.value.date)) throw new Error("Debt date cannot be after an existing repayment.");
    const repayments = data.repayments.filter(p => p.debtId === mutation.value.id);
    const old = data.debts.find(d => d.id === mutation.value.id);
    if (repayments.length && old && (old.direction !== mutation.value.direction || account(old.accountId).currency !== a.currency)) throw new Error("Remove repayments before changing debt direction or currency.");
    if (debtPaid(data, mutation.value.id) > mutation.value.amount) throw new Error("Principal cannot be less than the amount already repaid.");
    return { ...data, debts: replace(data.debts, mutation.value) };
  }
  if (mutation.action === "repayment") {
    const d = data.debts.find(d => d.id === mutation.value.debtId); if (!d) throw new Error("Debt not found.");
    if (account(d.accountId).currency !== account(mutation.value.accountId).currency) throw new Error("Repayment account must use the debt’s currency.");
    const paid = data.repayments.filter(p => p.debtId === d.id && p.id !== mutation.value.id).reduce((s, p) => s + p.amount, 0);
    if (paid + mutation.value.amount > d.amount) throw new Error("Repayment exceeds the outstanding amount.");
    if (mutation.value.date < d.date) throw new Error("Repayment date cannot be before the debt date.");
    return { ...data, repayments: replace(data.repayments, mutation.value) };
  }
  const from = account(mutation.value.fromId), to = account(mutation.value.toId);
  if (from.id === to.id) throw new Error("Choose two different accounts.");
  if (from.currency === to.currency && mutation.value.amount !== mutation.value.receivedAmount) throw new Error("Same-currency transfers must have equal sent and received amounts. Record any fees as expenses.");
  return { ...data, transfers: replace(data.transfers, mutation.value) };
}
export function emptyData(name = "Friend"): FinanceData { return { history: [], transactions: [], goals: [], budgets: [], debts: [], repayments: [], transfers: [], accounts: [{ id: defaultAccountId, name: "Cash", type: "Cash", currency: "BDT", openingBalance: 0, includeInTotal: true }], settings: { name, currency: "BDT" } }; }
export function demoData(): FinanceData {
  const date = new Date(), month = monthKey(date), day = date.getDate();
  const at = (n: number) => `${month}-${String(Math.min(n, day)).padStart(2, "0")}`;
  const emergency = crypto.randomUUID(), trip = crypto.randomUUID(), laptop = crypto.randomUUID();
  const bank = crypto.randomUUID(), bkash = crypto.randomUUID(), nagad = crypto.randomUUID(), cash = defaultAccountId;
  const make = (type: Transaction["type"], amount: number, category: Category, note: string, n: number, accountId = bank, goalId?: string): Transaction => ({ id: crypto.randomUUID(), type, amount, category, note, date: at(n), accountId, ...(goalId ? { goalId } : {}) });
  return { ...emptyData("Alex"), accounts: [
    { id: bank, name: "Main bank", type: "Bank", currency: "BDT", openingBalance: 0, includeInTotal: true },
    { id: bkash, name: "bKash", type: "bKash", currency: "BDT", openingBalance: 200000, includeInTotal: true },
    { id: nagad, name: "Nagad", type: "Nagad", currency: "BDT", openingBalance: 50000, includeInTotal: true },
    { id: cash, name: "Cash", type: "Cash", currency: "BDT", openingBalance: 150000, includeInTotal: true },
    { id: crypto.randomUUID(), name: "Crypto wallet", type: "Crypto", currency: "USD", openingBalance: 12500, includeInTotal: true }
  ], goals: [
    { id: emergency, name: "Emergency fund", target: 5000000, deadline: `${date.getFullYear() + 1}-06-01`, color: "green", currency: "BDT" },
    { id: trip, name: "Japan adventure", target: 3000000, deadline: `${date.getFullYear() + 1}-09-15`, color: "orange", currency: "BDT" },
    { id: laptop, name: "New laptop", target: 2000000, deadline: `${date.getFullYear() + 1}-03-01`, color: "purple", currency: "BDT" }
  ], budgets: [
    { id: crypto.randomUUID(), category: "Food & drinks", amount: 500000, currency: "BDT" },
    { id: crypto.randomUUID(), category: "Shopping", amount: 300000, currency: "BDT" },
    { id: crypto.randomUUID(), category: "Transport", amount: 200000, currency: "BDT" }
  ], transactions: [
    make("income", 5200000, "Salary", "Monthly salary", 1), make("income", 850000, "Freelance", "Website design project", 5),
    make("expense", 1250000, "Housing", "A place to call home", 1), make("expense", 127800, "Food & drinks", "Weekly groceries", 2),
    make("expense", 24900, "Entertainment", "Movie night", 3, bkash), make("expense", 72400, "Bills", "Internet & phone", 3),
    make("expense", 89000, "Shopping", "A little wardrobe refresh", 4, bkash), make("expense", 18000, "Transport", "Ride home", 5, cash),
    make("expense", 24500, "Food & drinks", "Sunday coffee & brunch", 5, cash),
    make("saving", 600000, "Savings", "A little peace of mind", 2, bank, emergency),
    make("saving", 250000, "Savings", "Future work companion", 3, bank, laptop),
    make("saving", 150000, "Savings", "A step closer to Japan", 5, bank, trip)
  ] };
}
export function csvExport(transactions: Transaction[], currency: string, accounts: Account[] = []) {
  const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" : "") + value.replaceAll('"', '""')}"`;
  return [["Date", "Type", "Description", "Category", "Amount", "Currency", "Account"], ...transactions.map(t => {
    const a = accounts.find(a => a.id === t.accountId);
    return [t.date, t.type, t.note, t.category, (t.amount / 100).toFixed(2), a?.currency || currency, a?.name || ""];
  })].map(row => row.map(cell).join(",")).join("\r\n");
}
