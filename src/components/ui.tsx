"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X, ArrowDownLeft, ArrowUpRight, PiggyBank, Coffee, ShoppingBag, CarFront, House, HeartPulse, Clapperboard, GraduationCap, Plane, Zap, BriefcaseBusiness, Laptop, ChartNoAxesCombined, Ellipsis } from "lucide-react";
import type { Category, Transaction } from "@/lib/finance";
export const categoryIcons = { "Food & drinks": Coffee, Shopping: ShoppingBag, Transport: CarFront, Housing: House, Health: HeartPulse, Entertainment: Clapperboard, Education: GraduationCap, Travel: Plane, Bills: Zap, Other: Ellipsis, Salary: BriefcaseBusiness, Freelance: Laptop, Investments: ChartNoAxesCombined, Savings: PiggyBank };
export function CategoryIcon({ category, type }: { category: Category; type?: Transaction["type"] }) {
  const Icon = categoryIcons[category] || Ellipsis;
  return <span className={`category-icon ${type === "income" ? "income" : type === "saving" ? "saving" : category === "Food & drinks" || category === "Shopping" ? "warm" : ""}`}><Icon size={18} strokeWidth={1.7} /></span>;
}
export function Direction({ type }: { type: Transaction["type"] }) { const Icon = type === "income" ? ArrowDownLeft : type === "expense" ? ArrowUpRight : PiggyBank; return <Icon size={16} />; }
export function Dialog({ title, subtitle, children, onClose, error }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; error?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return <dialog ref={ref} className="modal" aria-labelledby="dialog-title" aria-describedby={subtitle ? "dialog-description" : undefined} onCancel={event => { event.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <div className="modal-heading"><div><h2 id="dialog-title">{title}</h2>{subtitle && <p id="dialog-description">{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></div>
    {error && <p className="inline-error dialog-error" role="alert">{error}</p>}
    {children}
  </dialog>;
}
export function Progress({ value, color = "green", label }: { value: number; color?: string; label: string }) {
  return <div className={`progress ${color}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(Math.min(100, Math.max(0, value)))} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}
export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><ChartNoAxesCombined size={26} /></span><h3>{title}</h3><p>{text}</p>{action}</div>;
}
