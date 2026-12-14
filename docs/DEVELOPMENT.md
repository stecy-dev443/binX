# BinX engineering log

## Baseline — 2026-12-14

- Inspected repository metadata and root contents. Repository was empty before the application foundation was added.
- Established Next.js App Router + TypeScript as the web foundation.
- Added a responsive BinX landing page, public crypto market watch, daily reference FX converter and health endpoint.
- Added Supabase email/password auth, confirmation callback, session refresh, protected customer dashboard and sign-out.
- Added wallet opening and ledger-backed balance APIs, integer minor-unit arithmetic, double-entry journal schema and per-currency posting guards.
- Added M-Pesa Daraja sandbox-first OAuth, STK Push, STK Query, deposit intents, callback correlation and verified KES deposit posting path.
- Added KES withdrawal request/reservation, customer history, admin review, audit records and AAL2/TOTP administrator guard. Withdrawal fees remain disabled until approved.
- Spot order lifecycle, matching engine and settlement remain unimplemented and disabled. B2C payout execution remains unimplemented.

## Local verification

- Locked dependency installation, dependency audit, TypeScript, finance unit tests, ESLint and Next.js production build passed in GitHub Actions.
- Seven initial migrations apply against a fresh local Supabase PostgreSQL database.
- Local pgTAP integration test passes for deposit posting, duplicate protection, withdrawal reservation, admin approval, payout posting and per-currency ledger reconciliation.
- Corrected journal immutability so draft entries can be posted while posted entries remain immutable.

## Dedicated infrastructure — 2026-12-14

- Identified dedicated Supabase project `Binx.com's Project` (`glzxngqjdszdvlvuqfob`), region `eu-west-1`, PostgreSQL 17.12.
- Applied all eight repository migrations in order. Supabase migration history records all eight successfully.
- Verified public tables, columns, foreign keys and RLS flags.
- A privilege audit found that API roles initially had no direct table privileges. Migration `20261214000800_api_grants_and_fk_indexes.sql` now grants server-only CRUD to `service_role`, authenticated users receive SELECT only on RLS-protected tables, and anonymous users cannot read profiles. Direct PostgreSQL checks confirm these privileges.
- Added 17 foreign-key indexes. Supabase's unindexed-foreign-key findings are cleared. Six informational RLS-without-policy findings remain intentional for private ledger, audit, payment and fee tables. The new indexes may be reported unused until real workload data exists.
- Added `supabase/tests/api_permissions.test.sql` with 12 pgTAP assertions for API privileges and RLS. All 12 passed in GitHub Actions run [#56](https://github.com/stecy-dev443/binX/actions/runs/49244426716).

## Vercel setup and deployment guard

- Linked Vercel project `binx` to `stecy-dev443/binX` on production branch `main`.
- Configured the public Supabase project URL and publishable key in Vercel across Preview, Production and Development. No service-role key or Daraja secret was added.
- Vercel Git integration automatically created production-target deployments from earlier pushes to `main`; the latest completed build before the guard reached READY. SSO protection is enabled on default Vercel domains. No custom domain or public production launch is configured.
- Added `vercel.json` with `git.deploymentEnabled.main = false` so future pushes to `main` do not automatically deploy. Other branches retain normal preview behavior.
- Production releases must be deliberately staged and reviewed after the acceptance gates pass.

## Outstanding work and limitations

- Configure `SUPABASE_SERVICE_ROLE_KEY` in Vercel encrypted environment settings; it must remain server-only.
- Configure Supabase Auth site URL, email confirmation and allowed redirect URLs for the chosen deployment URL.
- Test registration, confirmation, sign-in, sign-out, session refresh, customer RLS isolation, admin role separation and AAL2 against the dedicated project.
- Configure and test Daraja sandbox credentials and callback handling.
- Implement and test B2C payout execution, FX quote locking and customer conversions, spot trading lifecycle/matching/settlement, KYC/AML, sanctions screening, monitoring, backups and incident response.
- Complete legal/regulatory review, Safaricom production onboarding, settlement safeguarding, custody and liquidity arrangements before any real-money operation.
- No real-money operation is enabled.
