import { LedgerApp } from "@/components/ledger-app";
import { publicStructuredData } from "@/lib/site";
export default function Home() {
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(publicStructuredData()).replace(/</g, "\\u003c") }} /><LedgerApp /></>;
}
