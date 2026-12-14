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

No real-money operation is enabled. Daraja sandbox credentials, exchange-rate provider contract, KYC vendor, custody partner and regulatory approvals remain outstanding.

## Additional milestones — 2026-12-14

- Added email/password auth, confirmation callback, session refresh and protected customer dashboard.
- Added public Binance 24-hour crypto ticker and daily reference FX pair endpoint.
- Added exact integer minor-unit money conversion and ledger arithmetic tests.
- Added Daraja sandbox-first OAuth, STK Push and STK Query adapter; production mode requires an explicit live-enable switch.
- Added wallet account creation, balance read and withdrawal reservation/review/completion database routines.
- Added MFA/AAL2-protected admin withdrawal queue and TOTP enrollment page.
- Added KES M-Pesa deposit intents, callback correlation, provider status query and verified deposit journal posting.
- Added KES M-Pesa withdrawal request and destination capture. Withdrawal fees remain disabled until explicitly approved.
- CI passed TypeScript, deterministic finance tests, lint, dependency audit and Next.js production build.
- Local PostgreSQL integration tests passed for deposit and withdrawal accounting workflows, including idempotency and ledger reconciliation.

## Ledger posting correction — 2026-12-14

- Local PostgreSQL integration testing exposed that the posted-entry immutability trigger returned OLD on draft UPDATE operations, preventing a legitimate draft-to-posted transition.
- Added migration `20261214000700_fix_journal_entry_immutability.sql`: draft updates now return NEW; posted journal entries remain immutable.
- Re-ran the local accounting integration tests successfully.

## Dedicated infrastructure milestone — 2026-12-14

- Identified the dedicated Supabase project `Binx.com's Project` (`glzxngqjdszdvlvuqfob`), region `eu-west-1`, PostgreSQL 17.12.
- Confirmed it was initially empty; no public tables or migration history existed before deployment.
- Applied all seven repository migrations in order. Supabase migration history now records all seven successfully.
- Verified the expected public tables, columns, foreign keys and RLS flags after application.
- Queried Supabase security/performance/health issues. Six informational RLS-without-policy findings correspond to intentionally private tables with no client policies; eighteen unindexed foreign-key findings were recorded for review. No critical or warning-severity issue was returned by the scan.
- Linked Vercel project `binx` to GitHub repository `stecy-dev443/binX` on production branch `main`, with deployment explicitly disabled during project creation.
- Configured the public Supabase project URL and publishable key in Vercel across Preview, Production and Development. No service-role key or Daraja secret was added.
- No Vercel deployment has been created. Authentication, server-side service-role calls and Daraja remain untested end-to-end.


## API permission hardening and deployment status — 2026-12-14

- Applied migration `20261214000800_api_grants_and_fk_indexes.sql`; Supabase migration history records eight successful migrations.
- A live privilege audit found that API roles had no direct table privileges. The migration now grants server-only CRUD access to `service_role`, and grants authenticated users SELECT only on tables protected by existing RLS policies. Anonymous users cannot read profiles. Direct PostgreSQL checks confirm the expected privileges.
- Added 17 foreign-key indexes. The Supabase unindexed-foreign-key findings are cleared. Six informational RLS-without-policy findings remain intentional for private ledger, audit, payment and fee tables.
- Added `supabase/tests/api_permissions.test.sql` with 12 pgTAP assertions. The CI run for the new test suite is pending.
- Vercel Git integration automatically created a production-target deployment for commit `dbae8e4`; the build reached READY. SSO protection is enabled on default Vercel domains. No custom domain or public production launch is configured.
- Supabase project URL and publishable key are configured in Vercel. The server-only service-role key and Daraja secrets are not configured.
- End-to-end Supabase Auth, service-role-backed API calls and Daraja sandbox flows remain untested until the missing secrets and Auth redirect settings are configured.


## Deployment guard — 2026-12-14

- Added `vercel.json` with `git.deploymentEnabled.main = false` so new pushes to `main` do not automatically create production deployments while the platform is under development. Other branches retain normal preview behavior.
- Production releases must be deliberately staged and reviewed after the acceptance gates pass. The already-created production-target deployments remain protected by Vercel SSO on default domains.
