# BinX — Trade Beyond Limits

BinX is a multi-currency wallet and digital-asset exchange platform being engineered with a security-first, ledger-first architecture.

> **Safety status:** Development only. Deposits, withdrawals, custody, and live trading remain disabled until provider credentials, legal/regulatory approvals, custody arrangements, and operational controls have been independently verified.

## Architecture

- **Web:** Next.js App Router, TypeScript, Tailwind CSS.
- **Identity & data:** Supabase Auth and PostgreSQL with Row Level Security.
- **Financial core:** Immutable double-entry journal; balances are derived from posted journal lines, never edited directly.
- **Payments:** M-Pesa Daraja OAuth, STK Push and STK Query adapter. Callback persistence and verified deposit posting remain outstanding.
- **Rates:** Daily reference rates with provider source and timestamps. These are not executable trade quotes.
- **Crypto market watch:** Public Binance 24-hour ticker data for display only.
- **Trading:** Spot order lifecycle and matching/settlement are staged behind server-side controls. No live execution in this development baseline.

## Implemented application

- Responsive BinX black-and-yellow homepage.
- Email/password registration and sign-in flow with email confirmation callback.
- Protected customer dashboard and sign-out.
- Multi-currency wallet opening and ledger-backed balance read APIs.
- Integer minor-unit and decimal-rate arithmetic using BigInt.
- Customer withdrawal reservation, idempotency and available-balance checks in SQL routines.
- Admin withdrawal review queue with TOTP MFA / AAL2 checks.
- Admin approval/rejection audit events and verified payout posting routine.
- Public crypto market watch and daily reference currency converter.
- Health endpoint and CI verification pipeline.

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

The application source and first financial database routines are committed. CI has verified dependency installation, TypeScript, the deterministic financial unit tests, linting and Next.js production compilation. Database migrations have not been applied to a BinX Supabase project and payment callbacks have not been tested end-to-end. The application is not a complete exchange and has not passed production financial, regulatory or security acceptance testing.

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md), [docs/FINANCIAL-MODEL.md](docs/FINANCIAL-MODEL.md), [docs/DARAJA.md](docs/DARAJA.md), and [docs/ADMINISTRATION.md](docs/ADMINISTRATION.md).

## Non-negotiable financial controls

- All amounts use integer minor units plus an explicit ISO currency code.
- Posted journal entries balance to zero per currency.
- No client-side balance writes.
- Payment callbacks are correlated and verified against provider records.
- Withdrawal requests reserve funds atomically; rejection releases the reservation.
- A payout is complete only after provider confirmation and reconciliation.
- Administrative actions are attributable and audited.
