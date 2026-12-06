"use client";
import { money, type Transaction } from "@/lib/finance";
export const chartColors = ["#23664f", "#9db9a4", "#ddaa77", "#b3a2c5", "#d8d5cc", "#7599a0"];
export function CashflowChart({ transactions, month, currency }: { transactions: Transaction[]; month: string; currency: string }) {
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  const bins = Array.from({ length: 6 }, (_, index) => {
    const from = Math.floor(index * days / 6) + 1;
    const to = Math.floor((index + 1) * days / 6);
    const items = transactions.filter(t => { const day = Number(t.date.slice(8)); return day >= from && day <= to; });
    return { label: `${from}–${to}`, income: items.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0), expense: items.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0) };
  });
  const max = Math.max(...bins.flatMap(b => [b.income, b.expense]), 10000);
  const ceil = Math.ceil(max / 10000) * 10000;
  return <div className="cashflow-chart" role="group" aria-label={`Income and expense chart for ${month}. ${bins.map(b => `Days ${b.label}: income ${money(b.income, currency)}, expenses ${money(b.expense, currency)}`).join(". ")}`}>
    <div className="chart-y">{[1, 0.75, 0.5, 0.25, 0].map(n => <span key={n}>{new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(ceil * n / 100)}</span>)}</div>
    <div className="chart-plot"><div className="chart-grid">{[0, 1, 2, 3, 4].map(n => <i key={n} />)}</div>
      <div className="chart-columns">{bins.map(b => <div className="chart-column" key={b.label} tabIndex={0} aria-label={`Days ${b.label}: income ${money(b.income, currency)}, expenses ${money(b.expense, currency)}`}><div className="chart-tooltip" aria-hidden="true"><strong>Days {b.label}</strong><span>Income · {money(b.income, currency)}</span><span>Expenses · {money(b.expense, currency)}</span></div><div className="bar-pair"><span className="chart-bar income-bar" style={{ height: `${b.income / ceil * 100}%` }} title={`Income: ${money(b.income, currency)}`} /><span className="chart-bar expense-bar" style={{ height: `${b.expense / ceil * 100}%` }} title={`Expenses: ${money(b.expense, currency)}`} /></div><span className="x-label">{b.label}</span></div>)}</div>
    </div>
  </div>;
}
export function SpendingChart({ transactions, currency }: { transactions: Transaction[]; currency: string }) {
  const grouped = Object.entries(transactions.filter(t => t.type === "expense").reduce<Record<string, number>>((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc; }, {})).sort((a, b) => b[1] - a[1]);
  const groups = grouped.length > 5 ? [...grouped.slice(0, 4), ["Other categories", grouped.slice(4).reduce((s, g) => s + g[1], 0)] as [string, number]] : grouped;
  const total = groups.reduce((sum, g) => sum + g[1], 0);
  return <div className="spending-chart"><div className="donut-wrap"><svg viewBox="0 0 160 160" role="img" aria-label={`Total expenses ${money(total, currency)}. ${groups.map(g => `${g[0]} ${money(g[1], currency)}`).join(", ")}`}><circle cx="80" cy="80" r="63" fill="none" stroke="#eeefea" strokeWidth="18" />{groups.map(([name, amount], i) => {
    const length = amount / total * 395.84;
    const dashOffset = -groups.slice(0, i).reduce((sum, group) => sum + group[1] / total * 395.84, 0);
    return <circle key={name} cx="80" cy="80" r="63" fill="none" stroke={chartColors[i]} strokeWidth="18" strokeDasharray={`${Math.max(length - 4, 0)} ${395.84 - Math.max(length - 4, 0)}`} strokeDashoffset={dashOffset} transform="rotate(-90 80 80)" />;
  })}</svg><div className="donut-label"><span>Total spent</span><strong>{money(total, currency, true)}</strong></div></div>
    <div className="spending-legend">{groups.length ? groups.map(([name, amount], i) => <div key={name}><span className="legend-name"><i style={{ background: chartColors[i] }} />{name}</span><strong>{Math.round(amount / total * 100)}%</strong></div>) : <p className="muted text-center">No expenses this month.</p>}</div>
  </div>;
}
