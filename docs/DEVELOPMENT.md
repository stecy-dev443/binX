# BinX engineering log

## Baseline — 2026-12-14

- Inspected repository metadata and root contents. Repository was empty; no prior app, database migrations, integrations or deployment config existed.
- Established Next.js App Router + TypeScript as the web foundation.
- Added a responsive BinX landing page with explicit development-only status and no fabricated market prices.
- Added a health endpoint and environment template.
- Financial services are intentionally not exposed until database, provider and authorization controls are implemented and tested.

## Planned implementation sequence

1. Repository foundation and CI/type/lint/build verification.
2. Supabase Auth, profile roles and RLS.
3. Double-entry ledger, account model, posting functions and reconciliation.
4. Deposit intent and Daraja sandbox callback verification/idempotency.
5. Multi-currency rate snapshots and quote locking.
6. Withdrawal reservation, approval, payout adapter and reconciliation.
7. Spot trading order lifecycle and controlled settlement.
8. Admin portal, audit trails, monitoring and recovery runbooks.
9. Security review, integration/E2E tests and production-readiness review.

## Current limitations

This workspace has repository access but no confirmed BinX Supabase project reference, Daraja sandbox credentials, exchange-rate provider contract, KYC vendor, custody partner or regulatory approvals. No real-money operation is enabled.


## Additional milestones — 2026-12-14

- Added email/password auth, confirmation callback, session refresh and protected customer dashboard.
- Added public Binance 24-hour crypto ticker and daily reference FX pair endpoint.
- Added exact integer minor-unit money conversion and ledger arithmetic tests.
- Added Daraja sandbox-first OAuth, STK Push and STK Query adapter; production mode requires an explicit live-enable switch.
- Added wallet account creation, balance read and withdrawal reservation/review/completion database routines.
- Added MFA/AAL2-protected admin withdrawal queue and TOTP enrollment page.
- GitHub Actions has passed TypeScript, deterministic finance tests, lint and Next.js production build on the application baseline.
- No BinX Supabase project is currently connected; migrations and live integrations remain untested against a database.


## Deposit and withdrawal milestones — 2026-12-14

- Added KES M-Pesa deposit intents with idempotency and a claim state to prevent repeated STK prompts.
- Added Daraja callback correlation and STK status query before verified deposit posting.
- Added balanced KES settlement-asset/customer-liability journal posting and duplicate event protection.
- Added customer deposit status polling.
- Added KES withdrawal request and M-Pesa destination capture.
- Added owner-controlled withdrawal fee settings, disabled by default, and a server-side fee check before reservation.
- Added customer withdrawal history and admin review workflow.
- No B2C payout integration exists yet; approved requests remain reserved until an actual provider payout is verified.


## Reproducible build milestone — 2026-12-14

- Committed `package-lock.json` generated from the audited dependency tree.
- CI now uses `npm ci` and checks the dependency tree with `npm audit --audit-level=high`.
- Latest verified run passed: zero reported dependency vulnerabilities, TypeScript, all six finance tests, ESLint and Next.js production build.


## Ledger posting correction — 2026-12-14

- Local PostgreSQL integration testing exposed that the posted-entry immutability trigger returned OLD on draft UPDATE operations, preventing a legitimate draft-to-posted transition.
- Added migration `20261214000700_fix_journal_entry_immutability.sql`: draft updates now return NEW; posted journal entries remain immutable.
- Re-running the deposit and withdrawal accounting integration test to verify posted balances and payout reconciliation.


## Local PostgreSQL acceptance milestone — 2026-12-14

- All seven migrations apply successfully to a fresh Supabase local database in CI.
- The composite pgTAP workflow test passes for KES deposit posting, duplicate deposit idempotency, withdrawal reservation, duplicate withdrawal idempotency, admin approval, payout posting, duplicate payout completion and final per-currency ledger reconciliation.
- The test exposed and drove a fix to the draft journal entry update trigger; posted entries remain immutable.
- Full latest CI passed: `npm ci`, `npm audit --audit-level=high` (zero reported vulnerabilities), TypeScript, six unit tests, ESLint, Supabase migration/integration test and Next.js production build.
- This is local CI database verification only. A dedicated BinX Supabase project and real Daraja sandbox credentials are still required for provider integration testing.
