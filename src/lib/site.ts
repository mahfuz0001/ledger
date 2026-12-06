export const siteTitle = "Ledger — Income, expenses & savings in one place";
export const siteDescription = "Track income, expenses, savings, budgets, accounts, and borrowed or lent money with Ledger. A personal finance web app you can install on your phone.";

// Never publish a made-up domain or a database URL in search metadata.
export function publicSiteUrl(value = process.env.APP_URL): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    return new URL(url.origin);
  } catch { return null; }
}

export const publicFaqs = [
  { question: "What is Ledger?", answer: "Ledger is a personal finance web app for manually tracking income, expenses, savings goals, budgets, accounts, and money you borrow or lend. Each account starts empty with its own private records." },
  { question: "Can I install Ledger on my phone?", answer: "Yes. Open Ledger in your mobile browser and use Add to Home Screen on iPhone or Install app on supported Android browsers. Signing in, loading records, and saving changes require an internet connection; a fresh offline launch shows a reconnect page." },
  { question: "Can I track bKash, Nagad, cash, and multiple currencies?", answer: "Yes. Create separate bank, bKash, Nagad, cash, crypto-value, or custom accounts. New regular accounts default to BDT and crypto-value accounts to USD. Currencies stay separate, with no automatic conversion or live crypto prices." },
  { question: "Does Ledger connect to my bank?", answer: "No. Ledger is a manual ledger. You enter balances and activity yourself; it does not request bank credentials or automatically import bank transactions." },
  { question: "Can I record old freelance income without knowing the date?", answer: "Yes. Use Lifetime to add undated income or spending notes, mark estimates, and see them alongside dated lifetime totals. These notes do not change wallet balances. Avoid adding amounts already recorded as transactions." },
  { question: "How long do I stay signed in?", answer: "New sign-ins last up to 180 days on each device. Signing out, clearing cookies, private browsing, or browser policies can end access earlier. Your saved records remain in your account after a session expires. Sign out on shared devices." },
];

export function publicStructuredData() {
  const site = publicSiteUrl()?.origin;
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "WebSite", name: "Ledger", description: siteDescription, ...(site && { url: site }) },
    { "@type": "SoftwareApplication", name: "Ledger", applicationCategory: "FinanceApplication", operatingSystem: "Web, Android, iOS", description: siteDescription, ...(site && { url: site }), featureList: ["Income and expense tracking", "Savings goals and budgets", "Separate account balances and currencies", "Borrowed and lent money", "Undated lifetime income notes", "Installable progressive web app"] },
    { "@type": "FAQPage", mainEntity: publicFaqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
  ] };
}
