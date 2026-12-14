# BinX — Trade Beyond Limits

BinX is a multi-currency wallet and digital-asset exchange platform being engineered with a security-first, ledger-first architecture.

> **Safety status:** Development only. Deposits, withdrawals, custody, and live trading remain disabled until provider credentials, legal/regulatory approvals, custody arrangements, and operational controls have been independently verified.

## Architecture

- **Web:** Next.js App Router, TypeScript, Tailwind CSS.
- **Identity & data:** Supabase Auth and PostgreSQL with Row Level Security.
- **Financial core:** Immutable double-entry journal; balances are derived from posted journal lines, never edited directly.
- **Payments:** M-Pesa Daraja OAuth, STK Push, STK Query and verified KES deposit posting path. B2C payout execution remains outstanding.
- **Rates:** Daily reference rates with provider source and timestamps. These are not executable trade quotes.
- **Crypto market watch:** Public Binance 24-hour ticker data for display only.
- **Trading:** Spot order lifecycle and matching/settlement remain unimplemented and disabled.

## Implemented application

- Responsive BinX black-and-yellow homepage.
- Email/password registration, sign-in and email confirmation callback.
- Protected customer dashboard and sign-out.
- Multi-currency wallet opening and ledger-backed balance read APIs.
- Exact minor-unit money conversion and journal arithmetic using BigInt.
- Double-entry journal schema with per-currency posting guards.
- Wallet balance reservations and owner-controlled withdrawal fee settings.
- Customer KES M-Pesa withdrawal request flow, idempotency and balance checks.
- MFA/AAL2-protected administrator withdrawal review queue.
- Daraja sandbox-first STK Push, status query, callback correlation and verified KES deposit posting path.
- Public crypto market watch and daily reference currency converter.
- Health endpoint and CI dependency audit, typecheck, finance tests, lint and build.

## Requirements

- Node.js 20.9+
- npm 10+
- Dedicated Supabase project (required for authentication and database integration)

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the Supabase project URL, anon key and server-only service-role key.
3. Install dependencies: `npm install`.
4. Start development: `npm run dev`.
5. Apply migrations in `supabase/migrations` to a disposable development project only after review.
6. Run checks: `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`.

## Environment

See [`.env.example`](.env.example). Never commit real secrets. Never put a Supabase service-role key, Daraja secret, or private signing key in a `NEXT_PUBLIC_*` variable. Prefer adding production secrets directly to the hosting provider's encrypted environment settings.

## Current delivery status

Application source and the initial financial workflows are committed. GitHub Actions has passed dependency installation, TypeScript, deterministic financial unit tests, linting and Next.js production compilation on the previous verified milestones. Database migrations have not been applied to a BinX Supabase project; the latest deposit/withdrawal changes still require a fresh full CI run and database integration tests. No real payment has been executed. BinX is not a complete exchange and has not passed production financial, regulatory or security acceptance testing.

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md), [docs/FINANCIAL-MODEL.md](docs/FINANCIAL-MODEL.md), [docs/DARAJA.md](docs/DARAJA.md), [docs/DEPOSITS.md](docs/DEPOSITS.md), [docs/WITHDRAWALS.md](docs/WITHDRAWALS.md), [docs/ADMINISTRATION.md](docs/ADMINISTRATION.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Non-negotiable financial controls

- All amounts use integer minor units plus an explicit ISO currency code.
- Posted journal entries balance to zero per currency.
- No client-side balance writes.
- Payment callbacks are correlated to stored intents and verified against provider status.
- Withdrawal requests reserve funds atomically; rejection releases the reservation.
- A payout is complete only after provider confirmation and reconciliation.
- Administrative actions are attributable and audited.
