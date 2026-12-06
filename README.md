# Ledger

A responsive personal-finance PWA built with **Next.js 16 App Router, TypeScript, Tailwind CSS 4, and Neon Postgres**. Warm paper surfaces, forest-green accents, an editorial dashboard, responsive charts, and a mobile bottom navigation.

## What’s included

- Income, expense, and savings transaction creation, editing, deletion, category/search filters, and month selection.
- All-time available balance and monthly income, expenses, savings, cash-flow and category-spending charts.
- Monthly category budgets with remaining/over-budget states.
- Savings goals, deadlines, progress, and contributions linked to a goal.
- Monthly reports and CSV exports (including spreadsheet-formula neutralization).
- A **Lifetime** memory notebook for past freelance income and expenses without exact dates, optional rough periods, marked estimates, and all-time earned/spent/freelance totals.
- Named accounts for Bank, bKash, Nagad, Cash, Vintage cash, Crypto, and Other; opening balances, per-wallet expenses, and internal transfers.
- Borrowed/lent money with people, due dates, outstanding balances, and partial repayments from a chosen account.
- BDT defaults for new ledgers/regular accounts; USD defaults for new crypto wallets. Separate currency totals, no assumed exchange rates.
- Persistent Light / Dark / System appearance and a quick theme toggle.
- Styled shadcn/ui calendars for dates, deadlines, and reporting month selection.
- Private email/password accounts, server-side Neon access, salted scrypt password hashes, hashed session tokens, HTTP-only cookies, same-origin write checks, and per-email sign-in attempt limits.
- Version-checked writes to avoid silently overwriting changes from another tab/device.
- Installable PWA manifest, real PNG icons, maskable icon, Apple touch icon, service worker, and a public offline fallback.
- Keyboard-accessible native dialogs, reduced-motion support, status/error/empty states, and CSV export.

## Run locally

Requires Node.js **22.13+** and npm.

```sh
npm install
npm run dev
```

Open **http://localhost:3000**. Visitors see a welcome screen with **Create account** and **Sign in**, never sample balances. Connect Neon below to enable accounts. Without a database, the welcome screen remains available but account forms explain that setup is required. There is no browser-only/demo ledger fallback.

If port 3000 is occupied, use `npm run dev -- --port 3001` and set `APP_URL=http://localhost:3001` before using accounts.

## Connect Neon for real accounts

1. Create a Postgres database at [neon.tech](https://neon.tech).
2. Copy `.env.example` to `.env.local`.
3. Paste your Neon pooled connection string into `DATABASE_URL` and set `APP_URL` to your website’s exact origin (no path).
4. Create the tables:

   ```sh
   npm run db:push
   ```

5. Restart `npm run dev`.
6. Choose **Create account** on the welcome screen. Your account starts empty; sample data is never imported into it.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST/ledger?sslmode=require"
APP_URL="http://localhost:3000"
```

`DATABASE_URL` is server-only. Never prefix it with `NEXT_PUBLIC_` or commit `.env.local`. The setup script is idempotent and creates `users`, `sessions`, and `auth_attempts` tables. The application stores each user’s validated ledger in a JSONB document with an optimistic-lock version. This keeps mutations atomic and suitable for a personal ledger; a high-volume/shared accounting system should use normalized transactional tables.

### Money model

- Amounts are stored as **integer minor units** (cents for all supported currencies), never floating-point dollar values.
- This is a **manual ledger**, not a bank connection. Create your wallets under **Accounts**, entering the amount already held as an **opening balance** (not income). Then select the relevant wallet on each transaction.
- Physical wallet balance = opening balance + income − expenses + incoming transfers − outgoing transfers + borrowed principal − lent principal + repayments received − repayments made. Savings remain physically in their wallet, reserved for a goal.
- Available to spend = physical balance − reserved savings. The overview sums included accounts in your default reporting currency only; Accounts shows separate totals for every currency.
- Under **Accounts → New account / Edit account**, uncheck **Include in total balance** for collectible notes, vintage cash, or any separately tracked wallet. Excluded accounts keep their own balances, reservations, and history, but neither their balance nor their reserved savings counts toward combined/available totals. Account cards show their inclusion status. Transactions still count in activity reports, budgets, and goal progress—this option only controls balance totals. Existing and new wallets default to included, preserving previous totals; the choice persists in browser/Neon data without a database migration.
- Savings contributions are reservations, not expenses. They reduce available spending money and increase the linked goal’s progress. Correct/remove contributions in Transactions. The goal and contributing wallet must have the same currency.
- A goal with contributions cannot be deleted until those contributions are removed. Deleting a contribution returns that recorded amount to available balance.
- Budgets repeat monthly and count expenses in their category and currency only.
- Transfers between same-currency wallets use equal amounts. Across currencies, enter the actual sent and received amounts yourself; no live rate is assumed. Record transfer fees as expenses. Transfers can be removed from their history.
- Borrowing/lending is not income/spending. New debt principal affects its selected wallet by default; for an older debt already reflected in your opening balance, uncheck the principal-balance option. Repayments always move the selected same-currency wallet and reduce outstanding principal. Overpayments and repayments before the debt date are rejected. Deleting a debt also removes its repayments and recalculates balances.
- Crypto wallets track a manually entered fiat valuation (USD by default), not token quantities or live prices. All supported currencies use two decimal places. No exchange API or automatic revaluation is included.
- Negative wallet balances are permitted for manual reconciliation and shown as warnings.
- Future-dated entries are included in their month and all-time balance; dates are not an automatic scheduling system.
- Changing Settings currency changes reporting/defaults only; existing wallet, goal, budget, and transaction values retain their currencies. Linked accounts cannot change currency or be deleted until their records are moved/removed.
- Existing pre-wallet ledgers are migrated on load into a Cash account using their original currency. No old amounts are silently converted into BDT. New empty ledgers start with a BDT Cash account. The new fields remain in the existing Neon JSONB document; no additional database migration is required.

## Past earnings and spending, without dates

Open **Lifetime** in the sidebar (on mobile, open the top navigation menu). Choose **Add past entry** and enter a description and amount. Income defaults to Freelance; switch to Expense for old spending. An approximate period such as “college years” is optional, and uncertain amounts can stay marked as estimates. Entries can be edited or removed at any time.

Lifetime totals combine those notes with every dated income/expense transaction in the selected currency, across all wallets—including wallets excluded from balance totals. Currencies are never converted or combined. Freelance earnings count only income categorized as Freelance. Earned minus spent is an activity total, **not** a current account balance; savings, transfers, opening balances, loans, and repayments are not earnings/spending. As with existing all-time figures, future-dated transactions are included too.

Past entries never change account balances, current available money, monthly reports, budgets, or savings goals. Add only amounts **not already recorded** in Transactions or another past entry. If you later create the dated transaction, remove the matching past entry yourself; there is no automatic duplicate detection. The totals are only as complete as your records and are approximate when estimates are included. The existing monthly CSV exports dated transactions only, not these undated notes.

Notes persist with the rest of the signed-in Neon ledger. Older saved ledgers automatically receive an empty notebook; no SQL migration is needed.

## Sign-in duration and old demo data

New registrations and sign-ins create a **180-day fixed session**, using the same expiry for the database session and an HTTP-only cookie (Secure in production, SameSite=Lax). Closing and reopening the browser does not normally sign you out. This is not a sliding session: after 180 days, sign in again. Existing sessions keep their original expiry until the next sign-in. Clearing cookies, private browsing, browser storage policies, or signing out can end access earlier. Use a personal device; sign out on shared devices. Each device has its own session, and signing out revokes only that device’s current session.

Signing out hides the ledger and returns to the welcome screen; it does not delete the account’s records. An expired save also returns to sign-in and does not save the pending change locally—re-enter it after signing in. Failed sign-outs show an error rather than falsely claiming success.

The application no longer reads or writes `ledger-demo-v1` local storage. Any older demo entries in that browser are left untouched, but are not shown, imported, or merged into an account. If you used those entries for real records, do not clear that browser’s storage before recovering them manually.

## Install on mobile

Deploy over **HTTPS** (localhost also works for testing).

- **Android / Chrome / Edge:** choose **Install Ledger** in the sidebar or use your browser’s install menu.
- **iPhone / iPad:** open the site in Safari → Share → **Add to Home Screen**.

The PWA is installable, but it deliberately **does not cache financial records or queue account writes offline**. If you lose connection while already viewing the app, the loaded view remains visible but account saves are blocked. A fresh offline launch displays a reconnect page. The service worker caches only `/offline.html`, not authenticated responses, HTML pages, APIs, or transaction data.

## Deploy

Deploy as a Node.js Next.js application (for example, Vercel).

1. Add `DATABASE_URL` and your HTTPS production `APP_URL` in the hosting environment.
2. Run database setup against the production Neon branch once, from a trusted environment.
3. Run `npm run build`; deploy with the host’s Next.js integration or `npm start`.
4. Use a single canonical origin. Preview deployments require their own correct `APP_URL` to permit writes.
5. Check account creation, sign-out, login, and a saved transaction on the deployed database before using real records.

No Neon credentials are bundled. Account flows require a configured database. Dashboard browser tests use test-only mocked authenticated API responses with sample fixtures; welcome tests also exercise the real unauthenticated API. These tests do not verify live Neon authentication or persistence.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

End-to-end tests build and start the production app on **port 3017** (separate from other dev projects). They cover transaction CRUD/persistence, savings contributions, budget creation, preferences, CSV download, source-specific expenses, wallet defaults, transfers, debt repayments, persistent dark mode, shadcn calendars inside dialogs, mobile navigation/overflow, empty states, screenshots, and PWA assets. Lifetime browser tests also cover undated entry creation, reload, editing, deletion, estimates, currency separation, unchanged monthly/wallet figures, and mobile dark-mode layout. Unit tests additionally cover lifetime totals and historical-entry validation, wallet math, legacy migration, debt integrity, currency constraints, and overpayment prevention. Additional tests cover server-rendered public content without JavaScript, FAQ/schema consistency, robots/sitemap/share assets, security headers, hover/focus chart feedback, reduced motion, streamed-body limits and content-type validation. Screenshots are written to `test-results/` (gitignored).

## Interaction polish, SEO, and answer-engine content

Statistical cards, goals, budgets, wallets, and debt cards have restrained hover feedback; rows and controls highlight appropriately. Read-only cards retain a normal cursor. Chart day groups expose exact income/expense values on hover **and keyboard focus**, with accessible labels. Touch users can focus chart groups; layouts do not depend on hover. Reduced-motion preferences disable card movement.

The public welcome page is present in the initial server-rendered HTML, including a descriptive heading, semantic feature content, and expandable FAQs that work without JavaScript. Sign-in and financial tracking still require JavaScript. Metadata includes a title/description, Open Graph/Twitter sharing, and `public/social-card.png`. `src/lib/site.ts` centralizes matching visible FAQs and WebSite/SoftwareApplication/FAQPage JSON-LD; serialization escapes `<`. No fabricated ratings, pricing, organization claims, or user data are included.

Set **`APP_URL` to the final HTTPS origin before building/deploying**. The canonical link, social image URLs, and single-public-page sitemap derive from that origin; if it is absent or invalid, URL-specific fields are omitted instead of inventing a domain. `robots.txt` discourages crawling APIs/offline fallback; private APIs also send noindex headers. Authentication, not robots, protects records. Use a separate staging deployment with host-level noindex/password protection if needed.

Submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools, validate the public JSON-LD and social share card, and monitor indexing after launch. Clear answers and structured data help search/answer engines understand the app; **rankings, AI citations, and rich results are not guaranteed**. FAQ rich-result eligibility is restricted by search providers. There is no magic AEO tag.

## Security

See **[SECURITY.md](SECURITY.md)** for implemented safeguards, limitations, and the prioritized deployment checklist. New layers include streamed JSON body limits, JSON content-type enforcement, API noindex, a limited anti-embedding/base/object/form CSP, and production HSTS. This is not a full script CSP, a penetration-test report, or a claim of end-to-end encryption.

## Project layout

```text
src/app/                  App shell, metadata, manifest, global Tailwind/CSS theme
src/app/api/auth/         Register, sign in, session check, sign out
src/app/api/data/         Authenticated finance reads and versioned mutations
src/components/           Dashboard, charts, accessible dialogs, forms
src/lib/finance.ts        Types, validation, integer-cent math, CSV, demo data
src/lib/auth.ts           Password hashing, session cookies, origin checks, limits
src/lib/db.ts             Server-only Neon client
src/lib/use-ledger.ts     Client loading, persistence, mutation/error handling
scripts/setup-db.ts       Idempotent schema setup
public/                   PWA assets and non-sensitive offline page
```

## Current boundaries

This app provides manual personal tracking, not accounting/tax/financial advice. Bank sync, recurring transactions, transfers back out of savings, multi-currency conversion, email verification, password reset, MFA, account deletion, and data import are not implemented. CSV is an export, not a full restorable backup. Configure Neon backups/branching and keep your password in a password manager.

Before opening registration to the public, add email verification and a password-reset flow, infrastructure/IP-level abuse limits or bot protection (the built-in limit is per email), and a privacy/data-retention policy. Expired sessions are rejected but not automatically pruned; schedule cleanup for expired sessions and stale `auth_attempts` rows. Review access, backups, monitoring, and data residency for your deployment.
