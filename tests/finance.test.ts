import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMutation, csvExport, emptyData, goalSaved, totals, transactionSchema, defaultAccountId, type Goal, type Transaction } from "../src/lib/finance";
const goal: Goal = { id: crypto.randomUUID(), name: "Rainy day", target: 100000, deadline: "2027-06-01", color: "green", currency: "BDT" };
const make = (type: Transaction["type"], amount: number): Transaction => ({ id: crypto.randomUUID(), type, amount, accountId: defaultAccountId, category: type === "saving" ? "Savings" : "Other", date: "2026-12-05", note: "Test entry", ...(type === "saving" ? { goalId: goal.id } : {}) });
test("integer cents prevent floating point drift and savings reduce available balance", () => {
  assert.deepEqual(totals([make("income", 100000), make("expense", 12345), make("saving", 20000)]), { income: 100000, expense: 12345, savings: 20000, balance: 67655 });
});
test("saving entries need a real goal, and goal deletion preserves contribution integrity", () => {
  const data = { ...emptyData(), goals: [goal] }; const transaction = make("saving", 1200);
  const next = applyMutation(data, { action: "transaction", value: transaction });
  assert.equal(goalSaved(next, goal.id), 1200);
  assert.throws(() => applyMutation(next, { action: "delete", entity: "goals", id: goal.id }), /contributions/);
  assert.throws(() => applyMutation(emptyData(), { action: "transaction", value: transaction }), /not found/);
});
test("editing transactions replaces, rather than duplicates, entries", () => {
  const transaction = make("expense", 500); const data = { ...emptyData(), transactions: [transaction] };
  const next = applyMutation(data, { action: "transaction", value: { ...transaction, amount: 1000 } });
  assert.equal(next.transactions.length, 1); assert.equal(totals(next.transactions).expense, 1000);
});
test("budgets stay unique by category", () => {
  const value = { id: crypto.randomUUID(), category: "Shopping" as const, currency: "BDT" as const, amount: 10000 };
  const first = applyMutation(emptyData(), { action: "budget", value });
  const next = applyMutation(first, { action: "budget", value: { ...value, id: crypto.randomUUID(), amount: 15000 } });
  assert.equal(next.budgets.length, 1); assert.equal(next.budgets[0].amount, 15000);
});
test("invalid dates, zero amounts, fractional cents, and missing savings goals are rejected", () => {
  assert.equal(transactionSchema.safeParse({ ...make("expense", 100), date: "2026-02-30" }).success, false);
  assert.equal(transactionSchema.safeParse(make("expense", 0)).success, false);
  assert.equal(transactionSchema.safeParse(make("expense", 1.5)).success, false);
  const saving = make("saving", 100); delete saving.goalId;
  assert.equal(transactionSchema.safeParse(saving).success, false);
});
test("CSV escapes quotes and neutralizes spreadsheet formulas", () => {
  const csv = csvExport([{ ...make("income", 2500), note: '=HYPERLINK("bad")' }], "USD");
  assert.ok(csv.includes('"\'=HYPERLINK(""bad"")"')); assert.ok(csv.includes('"25.00","USD"'));
});
