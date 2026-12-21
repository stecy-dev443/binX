# BinX — Trade Beyond Limits

BinX is a multi-currency wallet and digital-asset exchange platform built around a security-first, ledger-first architecture.

> **Release status:** Restricted development/preview. The wallet, deposits and withdrawals have implementation foundations, but hosted payment flows are not yet end-to-end verified. Spot trading, P2P, custody and live money movement remain disabled until provider, security, legal and operational acceptance gates pass.

## Architecture

- **Web:** Next.js 16 App Router, TypeScript and Tailwind CSS.
- **Identity & data:** Supabase Auth and PostgreSQL with Row Level Security.
- **Financial core:** Immutable double-entry journal; wallet balances derive from posted journal lines, never client-side balance writes.
- **Payments:** M-Pesa Daraja OAuth, STK Push, STK Query, callback authentication/correlation and verified KES deposit posting. B2C payout execution is not implemented.
- **KYC:** Private case/storage foundation and staff-review UI exist. The hosted database now has the customer-submission fields and service-role-only submit/review RPCs. Customer submission and admin review remain paused by default pending isolated end-to-end, privacy and compliance acceptance; review is manual and automated identity verification is not connected.
- **Rates:** Daily reference rates with provider source and timestamps. These are not executable trade quotes.
- **Crypto market watch:** Public Binance ticker/depth/trade data for display only; it is not BinX liquidity. The wallet currently enables fiat currencies only; BTC/ETH/USDT custody and crypto deposit/withdrawal networks are not connected.
- **Trading:** A pure in-memory matching core exists, but there is no persistent order API, balance reservation, database matching/settlement or live liquidity. Order submission remains disabled.
- **P2P:** Not implemented; the customer-facing destination is a preview, not a marketplace.

## Implemented application

- Responsive BinX black-and-yellow customer experience and exchange terminal.
- Email/password registration, sign-in and email-confirmation callback.
- Protected customer dashboard, account centre and sign-out.
- Multi-currency wallet opening and ledger-backed balance reads.
- Wallet overview with balance visibility control and Deposit, Withdraw, Exchange and Earn sections.
- Exact minor-unit money conversion and journal arithmetic using BigInt.
- Double-entry journal schema, per-currency posting guards and wallet balance reservations.
- Customer KES M-Pesa withdrawal requests with idempotency and balance checks.
- MFA/AAL2-protected administrator withdrawal review queue.
- KES M-Pesa STK deposit intent, pending-request lock, status lookup, authenticated callback and provider-query verification code.
- KYC customer submission and privileged staff-review UI are implemented; the workflow remains disabled pending isolated end-to-end, privacy and compliance acceptance.
- Staff invitation/authority controls. Transactional email outbox is not integrated into this release branch.
- Public crypto market watch and daily reference currency converter.

## Requirements

- Node.js 20.9+
- npm 10+
- Dedicated Supabase project

## Local setup

1. Copy .env.example to .env.local.
2. Add the Supabase project URL, publishable key and server-only service-role key.
3. Add Daraja sandbox values only when testing the sandbox; include the callback token and matching public HTTPS callback URL.
4. Install locked dependencies with npm ci.
5. Confirm required variable names are present in .env.local and Vercel settings without printing secret values.
6. Start development with npm run dev.
7. Apply reviewed migrations only to a disposable development database.
8. Run npm run typecheck, npm run test, npm run lint and npm run build.

## Environment and secret handling

See .env.example, docs/OWNER-INPUT.md, docs/DEPLOYMENT.md, docs/DARAJA.md and docs/SECURITY.md. Never commit real secrets. Never put a Supabase service-role key, Daraja consumer secret, passkey or callback token in a NEXT_PUBLIC_* variable, source file, issue, screenshot or chat.

## Verification status — 18 December 2026

- The dedicated BinX Supabase project is ACTIVE_HEALTHY; 17 migrations are recorded in its migration history, including the KYC submission/review reconciliation applied on 18 December 2026.
- GitHub Actions PR run #344 passed locked dependency installation, npm audit at the configured high-severity threshold, TypeScript, unit tests, ESLint, local Supabase startup, migration reset, database tests, Next.js production build and cleanup.
- Vercel reports READY deployments, but the latest inspected Preview and production-target deployments do not match the latest release-branch head. Default Vercel deployment domains are SSO-protected. The Preview shares the hosted Supabase project and is not safe for authenticated or data-mutating QA.
- Vercel environment variables are configured, and the operator confirms that M-Pesa STK prompting works. This does not by itself prove callback receipt or ledger posting: the latest database check found four submitted deposit intents, one failed intent, and no posted payment events or journal entries. No wallet credit has been demonstrated. The callback path now permits a delayed callback to recover an intent failed only by the legacy STK-initiation failure path, and only after provider status, amount, phone number and receipt metadata all match. The existing failed legacy intent remains uncredited until its receipt metadata can be independently recovered.
- Withdrawal requests, admin review and MFA-protected KES fee configuration are implemented; the fee schedule remains disabled until authorized staff enable it. Daraja B2C payout execution is not implemented. Spot order persistence/matching/settlement and P2P are not implemented. The hosted KYC schema now includes the submission fields and the submit_kyc_case/review_kyc_case RPCs. The workflow remains disabled until isolated end-to-end, privacy and compliance acceptance is completed. Review is manual; no automated identity-verification provider is connected.
- BinX is not a complete or publicly launched exchange and has not passed production financial, regulatory, custody, security or operational acceptance.

## Non-negotiable financial controls

- All amounts use integer minor units plus an explicit currency code.
- Posted journal entries balance to zero per currency.
- No client-side balance writes.
- Payment callbacks are authenticated, correlated to stored intents and verified against provider status before posting.
- Unknown STK outcomes remain pending; never invite a blind retry.
- Withdrawal requests reserve funds atomically; rejection releases the reservation.
- A payout is complete only after provider confirmation and reconciliation.
- Administrative actions are attributable and audited.
- No public financial activity until all required approvals and acceptance gates pass.
