import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMutation, balanceTotals, emptyData, lifetimeTotals, mutationSchema, normalizeData, type FinanceData, type HistoricalEntry } from "../src/lib/finance";
const id = () => crypto.randomUUID();
const past = (overrides: Partial<HistoricalEntry> = {}): HistoricalEntry => ({ id: id(), type: "income", category: "Freelance", currency: "BDT", amount: 125000, description: "Old logo projects", period: "", estimated: true, ...overrides });

test("undated past entries change lifetime figures, not wallets or monthly activity", () => {
  const initial = emptyData();
  const before = balanceTotals(initial, "BDT");
  let data = applyMutation(initial, { action: "history", value: past() });
  data = applyMutation(data, { action: "history", value: past({ type: "expense", category: "Education", amount: 25000, period: "College years" }) });
  assert.deepEqual(balanceTotals(data, "BDT"), before);
  assert.deepEqual(data.transactions, []);
  assert.deepEqual(data.budgets, []);
  assert.deepEqual(lifetimeTotals(data, "BDT"), { income: 125000, expense: 25000, net: 100000, freelance: 125000, historicalIncome: 125000, historicalExpense: 25000, trackedIncome: 0, trackedExpense: 0, estimatedCount: 2 });
  assert.equal(data.history.find(e => e.type === "income")?.period, "");
});

test("lifetime combines all dates and wallet inclusion states, isolates currencies and ignores money movements", () => {
  let data = emptyData(); const bank = data.accounts[0];
  data = applyMutation(data, { action: "account", value: { ...bank, openingBalance: 999999, includeInTotal: false } });
  const usd = { ...bank, id: id(), name: "USD", currency: "USD" as const };
  data = applyMutation(data, { action: "account", value: usd });
  data = applyMutation(data, { action: "goal", value: { id: id(), name: "Emergency", currency: "BDT", target: 10000, deadline: "2030-01-01", color: "green" } });
  for (const entry of [
    { type: "income", category: "Freelance", amount: 10000, date: "2020-01-01", accountId: bank.id },
    { type: "income", category: "Salary", amount: 20000, date: "2026-12-01", accountId: bank.id },
    { type: "expense", category: "Shopping", amount: 4000, date: "2021-03-01", accountId: bank.id },
    { type: "saving", category: "Savings", amount: 3000, date: "2026-12-01", accountId: bank.id, goalId: data.goals[0].id },
    { type: "income", category: "Freelance", amount: 75000, date: "2026-12-01", accountId: usd.id },
  ] as const) data = applyMutation(data, { action: "transaction", value: { ...entry, id: id(), note: "" } });
  data = applyMutation(data, { action: "history", value: past({ amount: 40000, estimated: false }) });
  data = applyMutation(data, { action: "history", value: past({ currency: "USD", amount: 25000 }) });
  data = applyMutation(data, { action: "transfer", value: { id: id(), fromId: bank.id, toId: usd.id, amount: 5000, receivedAmount: 50, date: "2026-12-02", note: "" } });
  const debtId = id();
  data = applyMutation(data, { action: "debt", value: { id: debtId, direction: "borrowed", person: "Friend", amount: 10000, accountId: bank.id, date: "2026-12-01", note: "", affectsBalance: true } });
  data = applyMutation(data, { action: "repayment", value: { id: id(), debtId, accountId: bank.id, amount: 1000, date: "2026-12-02" } });
  const summary = lifetimeTotals(data, "BDT");
  assert.equal(summary.income, 70000); assert.equal(summary.freelance, 50000);
  assert.equal(summary.expense, 4000); assert.equal(summary.net, 66000);
  assert.equal(summary.trackedIncome, 30000); assert.equal(summary.estimatedCount, 0);
  assert.equal(lifetimeTotals(data, "USD").income, 100000);
  assert.equal(lifetimeTotals(data, "EUR").income, 0);
});

test("past entry edit replaces, delete removes, legacy normalization adds an empty notebook", () => {
  const entry = past();
  let data = applyMutation(emptyData(), { action: "history", value: entry });
  data = applyMutation(data, { action: "history", value: { ...entry, amount: 777, period: "Around 2018", estimated: false } });
  assert.equal(data.history.length, 1); assert.equal(lifetimeTotals(data, "BDT").income, 777);
  const restored = normalizeData(JSON.parse(JSON.stringify(data)) as FinanceData);
  assert.deepEqual(restored.history, data.history);
  data = applyMutation(data, { action: "delete", entity: "history", id: entry.id });
  assert.equal(lifetimeTotals(data, "BDT").income, 0);
  const legacy = { ...emptyData() } as Partial<FinanceData>; delete legacy.history;
  const migrated = normalizeData(legacy as FinanceData);
  assert.deepEqual(migrated.history, []); assert.deepEqual(migrated.accounts, legacy.accounts);
});

test("past entries accept unknown dates but validate amount, category, currency, description and estimate flag", () => {
  const value = past();
  assert.equal(mutationSchema.safeParse({ action: "history", value }).success, true);
  assert.equal(mutationSchema.safeParse({ action: "history", value: { ...value, period: "I can’t remember" } }).success, true);
  for (const invalid of [{ amount: 0 }, { amount: -1 }, { amount: 1.23 }, { amount: 100_000_000_001 }, { description: "  " }, { description: "a".repeat(121) }, { period: "a".repeat(81) }, { currency: "XYZ" }, { type: "saving" }, { estimated: "true" }, { category: "Shopping" }, { type: "expense", category: "Freelance" }]) {
    assert.equal(mutationSchema.safeParse({ action: "history", value: { ...value, ...invalid } }).success, false, JSON.stringify(invalid));
  }
  assert.equal(mutationSchema.safeParse({ action: "delete", entity: "history", id: value.id }).success, true);
});
