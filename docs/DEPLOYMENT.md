# BinX deployment runbook

## 1. Connected infrastructure

- Dedicated Supabase project: BinX, reference glzxngqjdszdvlvuqfob, region eu-west-1, PostgreSQL 17.
- Supabase status last checked: ACTIVE_HEALTHY.
- Vercel project: binx, linked to stecy-dev443/binX.
- Vercel production branch setting: main. Automatic Git deployment from main is disabled by vercel.json; feature branches create Preview deployments.
- Vercel project reports SSO protection on default deployment domains (all except custom domains). The custom domain binx.bbroot.com is verified.
- READY deployment status is not evidence of public launch or payment readiness. The latest inspected Preview and production-target deployments did not match the latest release-branch head. Confirm the deployed commit and domain mapping before any runtime test.
- The Preview shares the hosted BinX Supabase project. Do not use it for authenticated or data-mutating QA until an isolated database environment exists.

## 2. Hosted migration status

The connected BinX Supabase project currently records 17 migrations:

1. 20261214082200 — binx_financial_core
2. 20261214082207 — binx_wallet_withdrawal_rpcs
3. 20261214082214 — binx_wallet_balance_read
4. 20261214082220 — binx_admin_withdrawal_queue
5. 20261214082226 — binx_daraja_deposit_workflow
6. 20261214082232 — binx_mpesa_withdrawal_requests
7. 20261214082238 — fix_journal_entry_immutability
8. 20261214082826 — api_grants_and_fk_indexes
9. 20261217050133 — binx_private_staff_authority_layer
10. 20261217050202 — activate_staff_invites_and_admin_finance_permissions
11. 20261217050433 — create_secure_kyc_case_foundation
12. 20261217050530 — lock_staff_financial_rpc_to_server
13. 20261217050855 — allow_pre_payout_withdrawal_cancellation
14. 20261217175214 — fix_daraja_failed_intent_callback_timestamp
15. 20261217175736 — binx_transactional_email_outbox
16. 20261218052128 — binx_kyc_submission_workflow_reconciled
17. 20261218052353 — binx_delayed_stk_callback_recovery

The migration list was read from the hosted project's migration history on 18 December 2026. Do not reapply these migrations in the hosted database. Local CI separately starts a fresh Supabase instance, resets migrations and runs database tests.

## 2A. Migration drift — partial reconciliation complete

The current release branch contains 16 migration files, and the hosted project records 17 migrations. Fifteen entries match exactly; the remaining differences are listed below.

**Present in the release branch but absent from hosted migration history:**
- 20261217090000 — binx_spot_trading_foundation

The KYC migration drift was resolved on 18 December 2026. The hosted database now records `20261218052128 — binx_kyc_submission_workflow_reconciled`, and the release branch contains the matching migration file. The hosted KYC table now has all four submission fields and both service-role-only submission/review RPCs. The delayed STK callback recovery migration `20261218052353 — binx_delayed_stk_callback_recovery` is also applied and present in the release branch.

**Present in hosted migration history but absent from the release branch:**
- 20261217175214 — fix_daraja_failed_intent_callback_timestamp
- 20261217175736 — binx_transactional_email_outbox

Related source files exist only on other branches and use different migration versions:
- feature/binx-binance-reference-ui has 20261217180000_fix_daraja_failed_intent_callback_timestamp.sql.
- feature/binx-transactional-emails has 20261217000100_binx_transactional_email_outbox.sql and a send-transactional-email Edge Function.

Do not rename, replay, or apply these files to the hosted project until their SQL is compared against the already-applied versions and the migration history is reconciled. The hosted migration was applied from the reviewed repository SQL and its columns, RPCs and private bucket were verified after application.

**Confirmed hosted impact after reconciliation:**
- The hosted `kyc_cases` table now includes `full_legal_name`, `date_of_birth`, `consented_at` and `consent_version`; `submit_kyc_case` and `review_kyc_case` are present and executable only by `service_role`. The private `binx-kyc-private` storage bucket is present. Keep the customer workflow disabled until isolated end-to-end tests and privacy/compliance acceptance are complete.
- The hosted database has email_delivery_events and the claim_email_delivery/finish_email_delivery functions, but the current release branch does not contain the corresponding migration or email worker. Do not claim transactional email is integrated in this release.
- The hosted database has no spot order/fill tables. The release-branch spot foundation migration is intentionally not applied; order entry must remain disabled. The Daraja callback handler now permits recovery only for a failed intent marked by the legacy STK-initiation failure reason with no provider result code. It still requires a successful STK Query and exact amount, phone and receipt matching before posting. The existing legacy failed intent remains uncredited because its receipt metadata was not retained.

The local CI migration reset validates the repository's migration set on a fresh local database. It does not prove that the hosted database matches that set. Use an isolated Supabase test branch and a reviewed reconciliation plan before any hosted schema change.


## 3. Environment configuration

The browser-safe Supabase project URL and publishable key are configured in Vercel. The server-only service-role credential is required by wallet, deposit, withdrawal, staff and KYC RPC paths. Vercel environment variables are configured and the operator confirms M-Pesa STK prompting works. A prompt alone is not proof of callback verification or ledger posting.

Configure in Vercel encrypted environment settings for Preview first:

- BINX_KYC_WORKFLOW_ENABLED=false — keep customer submission and admin review paused until isolated end-to-end tests and privacy/compliance acceptance are complete.
- SUPABASE_SERVICE_ROLE_KEY — server-only secret; never use the publishable key as a substitute.
- DARAJA_ENVIRONMENT=sandbox
- DARAJA_LIVE_ENABLED=false
- DARAJA_CONSUMER_KEY
- DARAJA_CONSUMER_SECRET
- DARAJA_SHORTCODE
- DARAJA_PASSKEY
- DARAJA_CALLBACK_TOKEN — high-entropy random shared secret.
- DARAJA_CALLBACK_URL — exact public HTTPS endpoint, for example https://<public-host>/api/webhooks/daraja?token=<same-secret>.

Generate the callback token locally, set it directly in Vercel and include the same value in the callback URL. Never send it in chat or commit it. Redact query strings from logs.

Vercel default deployment domains are SSO-protected; Safaricom cannot complete an interactive login. Do not use a protected vercel.app URL as the Daraja callback. Use a public HTTPS domain only after confirming it serves the current callback route without login. A verified custom domain does not by itself prove that the latest code is deployed there.

After changing environment variables, create a new Preview deployment and verify configuration readiness without printing secret values. Register the exact callback URL in the Daraja sandbox app. Keep production Daraja variables disabled until all gates pass.

## 4. Supabase Auth and access

- Configure the correct Auth site URL and exact allowed redirect URLs for the active domain.
- Test registration, email confirmation, sign-in, sign-out and session refresh using isolated test identities.
- Verify customer row isolation and staff role separation with separate accounts.
- Provision staff roles only through the trusted owner-controlled process, never user-editable metadata.
- Enroll TOTP and verify AAL2 before privileged admin access.
- Do not run authenticated or mutating tests against a Preview that shares the production Supabase project.

## 5. Administrator and withdrawal setup

1. Create the owner account through Supabase Auth.
2. Confirm email and sign in.
3. Verify the profile receives the default customer role.
4. Grant finance_admin or super_admin only through a trusted database-owner process after identity verification.
5. Enroll TOTP and verify AAL2 before opening privileged finance tools.
6. Approve a withdrawal fee schedule before enabling customer requests that depend on it.

Daraja B2C payout execution is not implemented. Admin approval does not mean a withdrawal has been paid.

## 6. Verification before launch

- Run CI: dependency install/audit, typecheck, unit tests, lint, fresh local Supabase startup/reset, database tests and production build.
- Test Auth and RLS with customer and staff identities in an isolated environment.
- Test STK success, cancellation, failure, timeout, duplicate callback, invalid callback token and provider-confirmed reconciliation.
- Test withdrawal reservation races, rejection release, cancellation and provider-confirmed payout when B2C exists.
- Reconcile journal balances against safeguarded funds.
- Verify backups, recovery, monitoring and incident response.
- Complete security review, legal/regulatory, KYC/AML, custody, liquidity and provider approvals.

## 7. Production gates

Do not enable DARAJA production mode or public financial activity until Safaricom production approval, legal authorization, settlement controls, reserve reconciliation, custody arrangements, KYC/AML, customer support and incident response are verified. Live spot trading and P2P are not implemented and must remain disabled.

## Rollback

Use Vercel's deployment rollback for application releases. Database migrations are not automatically reversible; take a backup before any migration and prepare a reviewed compensating migration. Never delete or rewrite posted ledger entries; use compensating journal entries.
