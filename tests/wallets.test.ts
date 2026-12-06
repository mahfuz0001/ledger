import { test } from "node:test";
import assert from "node:assert/strict";
import { accountBalance, accountReserved, balanceTotals, applyMutation, debtPaid, emptyData, normalizeData, mutationSchema, type FinanceData, type Debt, type Account, type Goal } from "../src/lib/finance";
const id = () => crypto.randomUUID();
const wallet = (name: string, currency: "BDT" | "USD" = "BDT"): Account => ({ id: id(), name, type: currency === "USD" ? "Crypto" : "Bank", currency, openingBalance: 100000, includeInTotal: true });
const setup = () => { const bank = wallet("Bank"), cash = wallet("Cash"), crypto = wallet("Crypto", "USD"); return { bank, cash, crypto, data: { ...emptyData(), accounts: [bank, cash, crypto] } }; };
const debt = (accountId: string, direction: Debt["direction"] = "borrowed"): Debt => ({ id: id(), accountId, direction, amount: 20000, date: "2026-12-05", person: "Friend", note: "", affectsBalance: true });
test("wallet money stays separate; savings reserve rather than remove physical cash", () => {
  const { bank, cash, data } = setup();
  const goal: Goal = { id: id(), name: "Rainy day", currency: "BDT", color: "green", deadline: "2027-01-01", target: 50000 };
  let next = applyMutation(data, { action: "goal", value: goal });
  next = applyMutation(next, { action: "transaction", value: { id: id(), accountId: bank.id, type: "saving", amount: 10000, category: "Savings", note: "", date: "2026-12-05", goalId: goal.id } });
  next = applyMutation(next, { action: "transaction", value: { id: id(), accountId: cash.id, type: "expense", amount: 1234, category: "Other", note: "", date: "2026-12-05" } });
  assert.equal(accountBalance(next, bank.id), 100000); assert.equal(accountReserved(next, bank.id), 10000);
  assert.equal(accountBalance(next, cash.id), 98766);
});
test("transfers conserve same-currency funds and require explicit cross-currency amounts", () => {
  const { bank, cash, crypto, data } = setup();
  const value = { id: id(), fromId: bank.id, toId: cash.id, amount: 5000, receivedAmount: 5000, date: "2026-12-05", note: "" };
  const next = applyMutation(data, { action: "transfer", value });
  assert.equal(accountBalance(next, bank.id), 95000); assert.equal(accountBalance(next, cash.id), 105000);
  assert.throws(() => applyMutation(data, { action: "transfer", value: { ...value, toId: bank.id } }), /different/);
  assert.throws(() => applyMutation(data, { action: "transfer", value: { ...value, receivedAmount: 4000 } }), /equal/);
  const fx = applyMutation(data, { action: "transfer", value: { ...value, toId: crypto.id, receivedAmount: 40 } });
  assert.equal(accountBalance(fx, crypto.id), 100040);
  assert.equal(applyMutation(next, { action: "delete", entity: "transfers", id: value.id }).transfers.length, 0);
});
test("borrowed and lent principals and partial repayments move the right wallets", () => {
  for (const direction of ["borrowed", "lent"] as const) {
    const { bank, cash, data } = setup(); const d = debt(bank.id, direction);
    let next = applyMutation(data, { action: "debt", value: d });
    const sign = direction === "borrowed" ? 1 : -1;
    assert.equal(accountBalance(next, bank.id), 100000 + sign * 20000);
    const repayment = { id: id(), debtId: d.id, accountId: cash.id, amount: 5000, date: "2026-12-05" };
    next = applyMutation(next, { action: "repayment", value: repayment });
    assert.equal(debtPaid(next, d.id), 5000); assert.equal(accountBalance(next, cash.id), 100000 - sign * 5000);
    const removed = applyMutation(next, { action: "delete", entity: "debts", id: d.id });
    assert.equal(removed.repayments.length, 0); assert.equal(accountBalance(removed, bank.id), 100000); assert.equal(accountBalance(removed, cash.id), 100000);
  }
});
test("existing debts skip principal cashflow; repayments still move actual money", () => {
  const { bank, data } = setup(); const d = { ...debt(bank.id), affectsBalance: false };
  const next = applyMutation(data, { action: "debt", value: d });
  assert.equal(accountBalance(next, bank.id), 100000);
  assert.equal(accountBalance(applyMutation(next, { action: "repayment", value: { id: id(), debtId: d.id, accountId: bank.id, amount: 5000, date: d.date } }), bank.id), 95000);
});
test("debt integrity rejects overpayment, wrong currencies and invalid dates/edits", () => {
  const { bank, crypto, data } = setup(); const d = debt(bank.id);
  const next = applyMutation(data, { action: "debt", value: d });
  const repayment = { id: id(), debtId: d.id, accountId: bank.id, amount: 5000, date: d.date };
  assert.throws(() => applyMutation(next, { action: "repayment", value: { ...repayment, amount: 20001 } }), /exceeds/);
  assert.throws(() => applyMutation(next, { action: "repayment", value: { ...repayment, accountId: crypto.id } }), /currency/);
  assert.throws(() => applyMutation(next, { action: "repayment", value: { ...repayment, date: "2026-12-04" } }), /before/);
  assert.throws(() => applyMutation(next, { action: "debt", value: { ...d, dueDate: "2026-12-01" } }), /Due date/);
  const paid = applyMutation(next, { action: "repayment", value: repayment });
  assert.throws(() => applyMutation(paid, { action: "debt", value: { ...d, amount: 4000 } }), /less than/);
  assert.throws(() => applyMutation(paid, { action: "debt", value: { ...d, date: "2026-12-06" } }), /after/);
  assert.throws(() => applyMutation(paid, { action: "debt", value: { ...d, direction: "lent" } }), /direction/);
  assert.throws(() => applyMutation(paid, { action: "account", value: { ...bank, currency: "USD" } }), /linked/);
  assert.throws(() => applyMutation(paid, { action: "delete", entity: "accounts", id: bank.id }), /linked/);
});
test("excluded accounts keep their records but omit both balance and reserved savings from totals", () => {
  const { bank, cash, crypto, data } = setup();
  const goal: Goal = { id: id(), name: "Collection", currency: "BDT", color: "green", deadline: "2027-01-01", target: 50000 };
  let next = applyMutation(data, { action: "goal", value: goal });
  next = applyMutation(next, { action: "transaction", value: { id: id(), accountId: cash.id, type: "saving", amount: 10000, category: "Savings", note: "", date: "2026-12-05", goalId: goal.id } });
  assert.deepEqual(balanceTotals(next, "BDT"), { held: 200000, reserved: 10000, available: 190000 });
  next = applyMutation(next, { action: "account", value: { ...cash, includeInTotal: false } });
  assert.deepEqual(balanceTotals(next, "BDT"), { held: 100000, reserved: 0, available: 100000 });
  assert.equal(accountBalance(next, cash.id), 100000); assert.equal(accountReserved(next, cash.id), 10000);
  assert.equal(next.transactions.length, 1);
  assert.deepEqual(balanceTotals(next, "USD"), { held: 100000, reserved: 0, available: 100000 });
  next = applyMutation(next, { action: "account", value: { ...bank, includeInTotal: false } });
  next = applyMutation(next, { action: "account", value: { ...crypto, includeInTotal: false } });
  assert.deepEqual(balanceTotals(next, "BDT"), { held: 0, reserved: 0, available: 0 });
  assert.equal(balanceTotals(next, "USD").held, 0);
  next = applyMutation(next, { action: "account", value: cash });
  assert.deepEqual(balanceTotals(next, "BDT"), { held: 100000, reserved: 10000, available: 90000 });
});
test("pre-option wallets default to inclusion and explicit exclusion survives normalization", () => {
  const { data, cash } = setup();
  const legacy = { ...data, accounts: data.accounts.map(({ includeInTotal, ...account }) => { void includeInTotal; return account; }) };
  const normalized = normalizeData(legacy as FinanceData);
  assert.ok(normalized.accounts.every(a => a.includeInTotal));
  const excluded = applyMutation(normalized, { action: "account", value: { ...cash, includeInTotal: false } });
  assert.equal(normalizeData(excluded).accounts.find(a => a.id === cash.id)?.includeInTotal, false);
  const parsed = mutationSchema.parse({ action: "account", value: legacy.accounts[0] });
  assert.equal(parsed.action === "account" && parsed.value.includeInTotal, true);
  assert.equal(mutationSchema.safeParse({ action: "account", value: { ...cash, includeInTotal: "false" } }).success, false);
});
test("legacy documents migrate without reinterpreting their currency or losing entries", () => {
  const current = emptyData();
  const legacy = { settings: { name: "Old account", currency: "USD" }, transactions: [{ id: id(), type: "income", amount: 1000, category: "Other", note: "Old", date: "2026-12-05" }], goals: [], budgets: [] };
  const migrated = normalizeData(legacy as unknown as FinanceData);
  assert.equal(migrated.accounts[0].currency, "USD"); assert.equal(migrated.transactions[0].accountId, migrated.accounts[0].id);
  assert.equal(accountBalance(migrated, migrated.accounts[0].id), 1000); assert.equal(current.settings.currency, "BDT");
  assert.equal(mutationSchema.safeParse({ action: "repayment", value: { id: id(), debtId: id(), accountId: id(), amount: -10, date: "2026-12-05" } }).success, false);
});
