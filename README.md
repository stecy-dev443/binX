# BinX — Trade Beyond Limits

BinX is a multi-currency wallet and digital-asset exchange platform being engineered with a security-first, ledger-first architecture.

> **Safety status:** Development only. Deposits, withdrawals, custody, and live trading remain disabled until provider credentials, legal/regulatory approvals, custody arrangements, and operational controls have been independently verified.

## Architecture

- **Web:** Next.js App Router, TypeScript, Tailwind CSS.
- **Identity & data:** Supabase Auth and PostgreSQL with Row Level Security.
- **Financial core:** Immutable double-entry journal; balances are derived from posted journal lines, never edited directly.
- **Payments:** M-Pesa Daraja adapter boundary; sandbox-first, signed/validated callbacks, idempotency.
- **Rates:** Daily reference rates with provider source and timestamps. These are not executable trade quotes.
- **Crypto market watch:** Public Binance 24-hour ticker data for display only.
- **Trading:** Spot order lifecycle and matching/settlement are staged behind server-side controls. No live execution in this development baseline.

## Requirements

- Node.js 20.9+
- npm 10+
- Supabase project (for auth/database integration)

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the Supabase project URL and publishable/anon key.
3. Install dependencies: `npm install`.
4. Start development: `npm run dev`.
5. Apply the SQL migration in `supabase/migrations` to a disposable development project only after reviewing it.

## Environment

See [`.env.example`](.env.example). Never commit real secrets. Never put a Supabase service-role key, Daraja secret, or private signing key in a `NEXT_PUBLIC_*` variable.

## Current delivery status

The initial repository foundation includes the public web shell, email/password authentication flow, protected customer dashboard, public crypto market watch, daily reference currency converter, health endpoint, financial arithmetic library and tests, configuration template, and a first database design migration. It is not a complete exchange and has not passed financial, security, or production acceptance testing.

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md), and [docs/FINANCIAL-MODEL.md](docs/FINANCIAL-MODEL.md).

## Non-negotiable financial controls

- All amounts use integer minor units (for example, cents) plus an explicit ISO currency code.
- Posted journal entries balance to zero per currency.
- No client-side balance writes.
- Payment callbacks are idempotent and verified against provider records.
- Withdrawal requests reserve funds atomically; rejection releases the reservation.
- A payout is complete only after provider confirmation and reconciliation.
- Administrative actions are attributable and audited.
