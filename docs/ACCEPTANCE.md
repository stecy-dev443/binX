# BinX acceptance checklist

## Verified repository and local CI baseline
- [x] Repository inspected; it was empty before development.
- [x] Next.js 16 / TypeScript application foundation committed.
- [x] Responsive black-and-yellow BinX homepage.
- [x] Public crypto market watch with source/time and fail-closed UI.
- [x] Daily reference FX converter with source, timestamp and attribution.
- [x] Supabase email/password auth flow and confirmation callback implemented.
- [x] Protected customer dashboard and sign-out.
- [x] Wallet opening API and ledger-backed wallet balance read API implemented.
- [x] Exact minor-unit money arithmetic and conversion rounding library.
- [x] Double-entry journal schema with per-currency posting guard.
- [x] Wallet reservation, admin review and payout-posting SQL routines written.
- [x] Admin withdrawal queue and AAL2/TOTP guard implemented.
- [x] Daraja OAuth, STK Push, STK Query, callback correlation and verified KES deposit posting path written.
- [x] KES withdrawal request API, destination capture and owner-controlled fee schedule written.
- [x] Committed npm lockfile and locked CI installation.
- [x] npm audit: zero reported vulnerabilities in the verified CI run.
- [x] TypeScript, six financial unit tests, ESLint and Next.js production build passed in the verified CI run.
- [x] All seven migrations apply successfully to a fresh local Supabase PostgreSQL database in CI.
- [x] Local pgTAP integration test passes for deposit posting, duplicate protection, withdrawal reservation, admin approval, payout posting and per-currency reconciliation.
- [x] Journal immutability corrected: draft entries can post; posted entries cannot be edited or deleted.
- [x] Dedicated BinX Supabase project created and verified ACTIVE_HEALTHY.
- [x] All eight repository migrations applied to the dedicated BinX Supabase project and recorded in migration history.
- [x] Server-only `service_role` has direct CRUD privileges; authenticated browser users have only RLS-protected SELECT grants; anonymous profile access is denied.
- [x] Seventeen foreign-key indexes added and verified.
- [x] Added 12 pgTAP assertions for API role privileges and RLS; all 12 passed in GitHub Actions run #56.
- [x] Expected public tables verified; RLS is enabled on all public application tables.
- [x] Supabase security, performance and health checks queried after migration; informational findings recorded for follow-up.
- [x] Vercel project `binx` linked to `stecy-dev443/binX` on `main`.
- [x] Initial Git-triggered production-target deployment reached READY; SSO protection is enabled for default Vercel domains. This is not a public production launch.
- [x] Added `vercel.json` to disable automatic Git deployments from `main`; non-main branches can still create previews.
- [x] Supabase project URL and publishable key configured as Vercel environment variables for Preview, Production and Development.

## Database and provider integration — outstanding
- [ ] Supabase registration, email confirmation, sign-in, sign-out and session refresh tested end-to-end.
- [ ] Customer/admin RLS and role separation tested with real Auth identities.
- [ ] Admin role provisioning and TOTP/AAL2 flow tested against Supabase Auth.
- [ ] Server-only `SUPABASE_SERVICE_ROLE_KEY` configured in Vercel encrypted environment settings.
- [ ] Supabase Auth site URL, email confirmation and allowed redirect URLs configured for the Vercel deployment URL.
- [ ] Daraja sandbox credentials configured.
- [ ] STK Push success, cancellation, failure and timeout tested against Safaricom sandbox.
- [ ] Callback persistence, provider status query and duplicate callback protection tested end-to-end.
- [ ] Verified deposit posting and settlement reconciliation tested against sandbox payments.
- [ ] Daraja B2C payout integration and provider-confirmed payout reconciliation implemented and tested.
- [ ] Live FX quote provider with approved terms and transaction quote locking implemented.
- [ ] Cross-currency customer conversions and fee accounting implemented.
- [ ] Spot order lifecycle, matching, fees, balances and execution settlement implemented.
- [ ] KYC/AML, sanctions screening, support and full admin operations implemented.
- [ ] Penetration test, security review, backup/restore and incident-response tests completed.

## Production gates
- [ ] Kenyan legal/regulatory review and required authorizations.
- [ ] Safaricom production API onboarding and approval.
- [ ] Verified settlement accounts and reserve reconciliation.
- [ ] Custody/liquidity arrangements for every offered asset.
- [ ] KYC/AML and sanctions-screening providers/processes.
- [ ] Owner-approved fees, limits, supported assets and withdrawal policies.
- [ ] Production secrets and monitored deployment environment.
- [ ] Public financial activity explicitly enabled only after all gates pass.
