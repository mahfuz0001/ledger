import Link from "next/link";
import { Flower2 } from "lucide-react";
export default function NotFound() {
  return <main className="boot-screen"><span className="brand"><span className="brand-mark"><Flower2 size={26} /></span>ledger.</span><p className="eyebrow">A LITTLE OFF THE PAGE</p><h1>Let’s get back to your ledger.</h1><p>This page isn’t here, but your next little step is.</p><Link className="button primary" href="/">Back to my ledger</Link></main>;
}
