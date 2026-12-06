"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Flower2, PiggyBank, ShieldCheck, Wallet } from "lucide-react";
import { AuthForm } from "./forms";
import { ThemeToggle } from "./theme-provider";
import { publicFaqs } from "@/lib/site";

export function Welcome({ configured, onSuccess, notice, checking = false }: { configured: boolean; onSuccess: () => Promise<boolean>; notice: string; checking?: boolean }) {
  const [mode, setMode] = useState<"login" | "register" | null>(null);
  return <div className="welcome-page">
    <header className="welcome-header"><Link href="/" className="brand" aria-label="Ledger home"><span className="brand-mark"><Flower2 size={25} /></span>ledger<span className="brand-period">.</span></Link><div className="welcome-header-actions"><ThemeToggle /><button className="button secondary" disabled={checking} onClick={() => setMode("login")}>Sign in</button></div></header>
    <main className="welcome-main">
      <section className="welcome-intro"><span className="eyebrow">A little intention. A little more freedom.</span><h1>Your money.<br />A space of its own.</h1><p>Bring your income, spending, savings, and everyday accounts together. A calmer way to keep track, wherever life takes you.</p><div className="welcome-actions"><button className="button primary" disabled={checking} onClick={() => setMode("register")}>Create account<ArrowRight size={17} /></button><button className="button secondary" disabled={checking} onClick={() => setMode("login")}>Sign in</button></div><p className="welcome-note"><ShieldCheck size={16} />Your own private ledger. No sample money. A fresh start.</p></section>
      <section className="welcome-card" aria-label="What you can track"><div className="welcome-card-icon"><Flower2 size={34} /></div><h2>A little clarity, every day.</h2><div className="welcome-feature"><Wallet size={22} /><div><h3>Every account, together</h3><p>Bank, bKash, Nagad, cash, and more. Know where your money is.</p></div></div><div className="welcome-feature"><PiggyBank size={22} /><div><h3>Plans worth saving for</h3><p>Build savings, follow budgets, and remember borrowed or lent money.</p></div></div><div className="welcome-feature"><ShieldCheck size={22} /><div><h3>Yours, on every device</h3><p>Sign in to your account on your phone or computer. Add Ledger to your home screen.</p></div></div><p className="welcome-session">Stay signed in for up to 180 days on this device. Sign out when using a shared device.</p></section>
    </main>
    <section className="welcome-faq" aria-labelledby="faq-heading"><span className="eyebrow">A few things worth knowing</span><h2 id="faq-heading">Simple answers. A clearer start.</h2><p className="faq-intro">A manual money tracker for everyday accounts, savings plans, and the bigger picture.</p>{publicFaqs.map(faq => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</section>
    {notice && <p className="welcome-status" role="status">{notice}</p>}
    {!checking && !configured && <p className="welcome-status" role="status">Account storage isn’t connected yet. Sign-in will be available when the site owner finishes setup.</p>}
    <footer className="welcome-footer">Your records stay with your account, not just this browser.</footer>
    {mode && <AuthForm key={mode} configured={configured} initialMode={mode} onClose={() => setMode(null)} onSuccess={onSuccess} />}
  </div>;
}
