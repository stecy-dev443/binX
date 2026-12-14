# BinX deployment runbook

## 1. Connected infrastructure

- Dedicated Supabase project: `glzxngqjdszdvlvuqfob` (`Binx.com's Project`, region `eu-west-1`, PostgreSQL 17).
- Vercel project: `binx`, linked to `stecy-dev443/binX` on production branch `main`.
- Vercel Git integration automatically built commit `dbae8e4` from `main` as a production-target deployment; the build reached READY. SSO protection is enabled for default Vercel domains (`all_except_custom_domains`). No custom domain is attached and this is not a public production launch.
- Added `vercel.json` with `git.deploymentEnabled.main = false`; future pushes to `main` are not automatically deployed. Other branches retain normal preview deployments. Production releases must be created deliberately after acceptance gates pass.
- Public Supabase URL and publishable key are configured in Vercel for Preview, Production and Development.
- Do not reuse another product's database.

## 2. Database migration status

All eight migrations below have been applied successfully to the dedicated BinX Supabase project and verified in migration history:

1. `20261214000100_binx_financial_core.sql`
2. `20261214000200_binx_wallet_withdrawal_rpcs.sql`
3. `20261214000300_binx_wallet_balance_read.sql`
4. `20261214000400_binx_admin_withdrawal_queue.sql`
5. `20261214000500_binx_daraja_deposit_workflow.sql`
6. `20261214000600_binx_mpesa_withdrawal_requests.sql`
7. `20261214000700_fix_journal_entry_immutability.sql`
8. `20261214000800_api_grants_and_fk_indexes.sql`

The first seven migrations pass against a fresh local Supabase PostgreSQL database in CI. The eighth migration adds server-only API grants and foreign-key indexes. Its 12-assertion API permission and RLS test passed in GitHub Actions run [#56](https://github.com/stecy-dev443/binX/actions/runs/49244426716). The dedicated project currently contains schema and reference currency/ledger configuration only; no customer or payment data has been loaded.

## 3. Configure Preview environment

Already configured in Vercel for all three targets (Preview, Production, Development):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase publishable key)

Still required in Vercel encrypted environment settings:
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, never exposed to the browser
- `DARAJA_ENVIRONMENT=sandbox`
- `DARAJA_LIVE_ENABLED=false`
- `DARAJA_CONSUMER_KEY`
- `DARAJA_CONSUMER_SECRET`
- `DARAJA_SHORTCODE`
- `DARAJA_PASSKEY`
- `DARAJA_CALLBACK_URL=https://<preview-domain>/api/webhooks/daraja`
- `EXCHANGE_RATE_PROVIDER_URL=https://open.er-api.com/v6/latest`

After the intended deployment URL is selected, add it to Supabase Auth's site URL and allowed redirect URLs. Configure the same HTTPS callback URL in the Daraja sandbox application.

Never send secrets in chat or commit them to GitHub.

## 4. Configure Supabase Auth

- Enable the intended email confirmation policy.
- Set the production site URL only when the production domain is approved.
- Add exact preview and production callback URLs to allowed redirect URLs.
- Test registration, confirmation, sign-in, sign-out and session refresh.
- Test customer isolation and admin role separation with separate accounts.
- Provision admin roles only through a trusted owner-controlled database process, never user-editable metadata.
- Enroll TOTP and verify AAL2 before admin access.

## 5. Provision administrator access

1. Create the owner account through Supabase Auth.
2. Confirm the email and sign in.
3. Verify the profile row was created with the default `customer` role.
4. Only after identity verification, have the database owner grant `finance_admin` or `super_admin` to the intended account.
5. Visit `/admin/security` and enroll a TOTP authenticator.
6. Verify AAL2 before accessing the admin withdrawal queue.

## 6. Configure withdrawal fees

The fee schedule is disabled by default. No fee has been invented. An authorized owner/admin must approve the KES fee and enable it through the server-only fee configuration routine before customer withdrawal requests can be reserved.

## 7. Verification before public launch

- Run CI: dependency audit, typecheck, financial unit tests, lint and production build.
- Run Supabase database tests for all migrations and RPCs against the dedicated project.
- Test Auth and RLS with customer, support and finance-admin accounts.
- Test STK Push success, cancellation, failure, timeout, duplicate callbacks and reconciliation.
- Test withdrawal reservation races, rejection release, approval and provider-confirmed payout.
- Reconcile ledger balances against real safeguarded funds.
- Verify backups and recovery.
- Complete legal, regulatory, KYC/AML, custody, liquidity and provider approvals.

## 8. Production gates

Do not set `DARAJA_ENVIRONMENT=production` or `DARAJA_LIVE_ENABLED=true` until Safaricom production approval, legal authorization, settlement controls, reserve reconciliation, custody arrangements and incident response have been verified. Live spot trading is not implemented and must remain disabled.

## Rollback

Use Vercel's deployment rollback for application releases. Database migrations are not automatically reversible; take a database backup before applying any migration and prepare a reviewed compensating migration for schema changes. Never delete or rewrite posted ledger entries; use compensating journal entries.
