# Ledger security notes

This is a manual personal-finance application, not a security certification. Passing automated tests is not proof of production security. Report suspected issues privately to the deployment owner; do not post financial records, passwords, session tokens, or database URLs in public issues.

## Protections implemented

- Passwords use salted scrypt hashes and timing-safe comparison; plaintext passwords are not persisted.
- Sessions use random 256-bit tokens; only SHA-256 token hashes are stored in Neon. Cookies are HTTP-only, SameSite=Lax, and Secure in production. New sessions have a fixed 180-day expiry. Sign-out revokes the current token, not every device.
- Private reads and writes resolve the user from their session. Account IDs supplied by the client do not select another user's document. SQL uses parameterized tagged queries.
- State-changing requests require the configured `APP_URL` origin. This supplements cookie protections; it does not replace authentication.
- Auth attempts have a persistent per-email limit of 15 attempts per 15 minutes. This is not an IP-level or distributed abuse defense.
- Server-side Zod validation, currency/reference/repayment checks, integer money values, and version-checked writes protect data integrity.
- JSON bodies are byte-limited while reading the stream: 4 KiB for authentication, 8 KiB for mutations. They require JSON content type; invalid JSON is rejected. Limits do not trust a supplied `Content-Length` alone. Also configure hosting-level request, connection, and timeout limits.
- Private APIs use `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`. Robots rules are crawler guidance, **not access control**. The service worker does not cache account data or authenticated HTML.
- Anti-framing headers (`X-Frame-Options: DENY`, CSP `frame-ancestors 'none'`), `nosniff`, restricted camera/microphone/location permissions, and a referrer policy are configured.
- Production responses send HSTS for one year, without `includeSubDomains` or preload. Serve the production app exclusively over HTTPS and redirect HTTP at the host. Browsers ignore HSTS received over HTTP.
- A deliberately limited CSP restricts base URLs, objects, framing, and form destinations. **It is not a script-src/XSS policy.** A complete nonce-based policy needs a separate Next.js integration and testing; do not add `unsafe-inline` and call it full XSS protection.
- Public structured data contains only product information and matching FAQs. No ledger records, users, emails, or account balances are included in sitemap, social images, or structured data.

## Highest-priority additions before a public launch

1. **Account recovery and verification:** expiring, single-use email verification/reset tokens; generic responses; strict delivery and reset rate limits; invalidate old sessions after password reset. No reset or email verification exists yet.
2. **Layered abuse protection:** trusted-edge IP/device limits, registration throttling, bot challenges where appropriate, and monitoring. Never trust arbitrary forwarded-IP headers. Per-email throttling alone is bypassable and can be used to deny access to a target email.
3. **Stronger account controls:** passkeys or MFA, change password, active-device list, revoke all sessions, and optional shorter sessions for shared devices. A 180-day cookie is convenient but increases the exposure window if a device/session is stolen. HTTP-only does not stop malicious same-origin scripts from making requests.
4. **Backup and recovery:** Neon backup/PITR settings appropriate to the plan, restricted restore access, and a tested restore procedure. CSV is not a complete backup: it omits accounts, debts, history, settings, and other state.
5. **Privacy and deletion:** publish the deployment owner's contact, privacy/retention/data-residency policy, export and account-deletion procedure. Do not claim end-to-end encryption: the server can read stored records.
6. **Operations:** least-privilege database credentials, secret rotation, dependency updates, sanitized security logs/alerts, and periodic expired-session/auth-attempt cleanup. Do not log request bodies, passwords, cookies, or connection strings.
7. **Defense in depth:** nonce-based script CSP with reporting, tested against Next.js hydration, theme scripts, charts, dialogs, and PWA installation. Consider a focused independent review before handling money records for a broad audience.

## Deployment checks

- Set `DATABASE_URL` privately and `APP_URL` to the exact public HTTPS origin, with no credentials. Rebuild after changing the public origin so canonical URLs, social metadata, and sitemap are correct.
- Run schema setup, then verify registration, sign-in, reload, write persistence, sign-out, and a second device on the real Neon database.
- Test **two distinct users** and verify neither can see or mutate the other's records. Automated dashboard tests use mocked authenticated responses, not a live Neon database.
- Inspect production response headers at the final public URL, including any CDN overrides. Confirm HTTPS redirect, no private API caching, and that database credentials never appear in browser bundles or logs.
- Confirm private browsing/shared-device behavior and document that signing out does not revoke other devices. Clearing cookies ends local access but does not delete server-side records.
