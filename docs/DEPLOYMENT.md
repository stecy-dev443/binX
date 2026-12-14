# BinX deployment runbook

## 1. Create isolated infrastructure

- Create a dedicated Supabase project for BinX. Do not reuse another product's database.
- Configure Supabase Auth email provider and allowed redirect URLs.
- Configure a Vercel project connected to `stecy-dev443/binX`.
- Use separate Preview and Production environment variables.
- Keep the application in development/preview mode until the acceptance gates are met.

## 2. Apply database migrations

Apply these files in order to a disposable development project first:

1. `20261214000100_binx_financial_core.sql`
2. `20261214000200_binx_wallet_withdrawal_rpcs.sql`
3. `20261214000300_binx_wallet_balance_read.sql`
4. `20261214000400_binx_admin_withdrawal_queue.sql`
5. `20261214000500_binx_daraja_deposit_workflow.sql`
6. `20261214000600_binx_mpesa_withdrawal_requests.sql`
7. `20261214000700_fix_journal_entry_immutability.sql`

Do not apply to production before reviewing the schema and passing database tests. These migrations have not yet been executed against a BinX database.

## 3. Configure Preview environment

Set these in Vercel's encrypted environment settings:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, never exposed to the browser
- `DARAJA_ENVIRONMENT=sandbox`
- `DARAJA_LIVE_ENABLED=false`
- `DARAJA_CONSUMER_KEY`
- `DARAJA_CONSUMER_SECRET`
- `DARAJA_SHORTCODE`
- `DARAJA_PASSKEY`
- `DARAJA_CALLBACK_URL=https://<preview-domain>/api/webhooks/daraja`
- `EXCHANGE_RATE_PROVIDER_URL=https://open.er-api.com/v6/latest`

After the preview domain is known, add it to Supabase Auth's allowed redirect URLs and configure the same HTTPS callback URL in the Daraja sandbox application.

## 4. Provision administrator access

1. Create the owner account through Supabase Auth.
2. Confirm the email and sign in.
3. Verify the profile row was created with the default `customer` role.
4. Only after identity verification, have the database owner grant `finance_admin` or `super_admin` to the intended account.
5. Visit `/admin/security` and enroll a TOTP authenticator.
6. Verify AAL2 before accessing the admin withdrawal queue.

Never grant roles through user-editable metadata or the public browser client.

## 5. Configure withdrawal fees

The fee schedule is disabled by default. No fee has been invented. An authorized owner/admin must approve the KES fee and enable it through the server-only fee configuration routine before customer withdrawal requests can be reserved.

## 6. Verification before public launch

- Run CI: dependency audit, typecheck, financial unit tests, lint and production build.
- Run Supabase database tests for all migrations and RPCs.
- Test Auth and RLS with customer, support and finance-admin accounts.
- Test STK Push success, cancellation, failure, timeout, duplicate callbacks and reconciliation.
- Test withdrawal reservation races, rejection release, approval and provider-confirmed payout.
- Reconcile ledger balances against real safeguarded funds.
- Verify backups and recovery.
- Complete legal, regulatory, KYC/AML, custody, liquidity and provider approvals.

## 7. Production gates

Do not set `DARAJA_ENVIRONMENT=production` or `DARAJA_LIVE_ENABLED=true` until Safaricom production approval, legal authorization, settlement controls, reserve reconciliation, custody arrangements and incident response have been verified. Live spot trading is not implemented and must remain disabled.

## Rollback

Use Vercel's deployment rollback for application releases. Database migrations are not automatically reversible; take a database backup before applying any migration and prepare a reviewed compensating migration for schema changes. Never delete or rewrite posted ledger entries; use compensating journal entries.
