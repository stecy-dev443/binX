# BinX — Trade Beyond Limits

BinX is a multi-currency wallet and digital-asset exchange platform being engineered with a security-first, ledger-first architecture.

> **Safety status:** Development only. Deposits, withdrawals, custody, and live trading remain disabled until provider credentials, legal/regulatory approvals, custody arrangements, and operational controls have been independently verified.

## Architecture

- **Web:** Next.js 16 App Router, TypeScript, Tailwind CSS.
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
- Health endpoint, committed npm lockfile and CI pipeline.

## Requirements

- Node.js 20.9+
- npm 10+
- Dedicated Supabase project (required for authentication and database integration)

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the Supabase project URL, anon key and server-only service-role key.
3. Install the locked dependencies: `npm ci`.
4. Start development: `npm run dev`.
5. Apply migrations in `supabase/migrations` to a disposable development project only after review.
6. Run checks: `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`.

## Environment

See [`.env.example`](.env.example). Never commit real secrets. Never put a Supabase service-role key, Daraja secret, or private signing key in a `NEXT_PUBLIC_*` variable. Prefer adding production secrets directly to the hosting provider's encrypted environment settings.

## Verification status

The previously verified GitHub Actions run passed locked dependency installation, npm audit (zero reported vulnerabilities), TypeScript, all six deterministic financial unit tests, ESLint, all seven initial migrations on a fresh local Supabase PostgreSQL instance, the deposit/withdrawal accounting integration test and Next.js production compilation. Eight migrations are now applied to the dedicated BinX Supabase project, including the API-role grants and foreign-key indexes. The new 12-assertion pgTAP test suite for API privileges and RLS passed in GitHub Actions run [#56](https://github.com/stecy-dev443/binX/actions/runs/49244426716). Vercel's Git integration automatically created a production-target deployment for commit dbae8e4, and its build reached READY. Vercel SSO protection is enabled on default deployment domains; this is not a public production launch. Automatic Git deployments from `main` are now disabled by `vercel.json`; feature branches can still generate previews. Supabase Auth/RLS end-to-end tests and Daraja sandbox tests remain outstanding. BinX is not a complete exchange and has not passed production financial, regulatory or security acceptance testing.

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md), [docs/FINANCIAL-MODEL.md](docs/FINANCIAL-MODEL.md), [docs/DARAJA.md](docs/DARAJA.md), [docs/DEPOSITS.md](docs/DEPOSITS.md), [docs/WITHDRAWALS.md](docs/WITHDRAWALS.md), [docs/ADMINISTRATION.md](docs/ADMINISTRATION.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Non-negotiable financial controls

- All amounts use integer minor units plus an explicit ISO currency code.
- Posted journal entries balance to zero per currency.
- No client-side balance writes.
- Payment callbacks are correlated to stored intents and verified against provider status.
- Withdrawal requests reserve funds atomically; rejection releases the reservation.
- A payout is complete only after provider confirmation and reconciliation.
- Administrative actions are attributable and audited.


## Exchange compatibility

See [Exchange Compatibility and Release Gates](docs/EXCHANGE_COMPATIBILITY.md) for the current market-data capabilities, explicit non-implemented trading components, validation evidence, and production blockers.
