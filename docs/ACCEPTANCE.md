# BinX acceptance checklist

## Verified repository baseline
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
- [x] Committed npm lockfile.
- [x] Latest CI: npm ci, npm audit (zero reported vulnerabilities), TypeScript, 6 finance tests, ESLint and production build all passed.

## Database and integration acceptance — outstanding
- [ ] Dedicated BinX Supabase project connected.
- [ ] All migrations applied to a disposable development database.
- [ ] SQL routines executed and tested against PostgreSQL.
- [ ] Supabase registration, email confirmation, sign-in, sign-out and session refresh tested end-to-end.
- [ ] Wallet creation and real ledger balances tested against the database.
- [ ] Withdrawal reservation concurrency and idempotency tested against PostgreSQL.
- [ ] Admin role provisioning and TOTP/AAL2 flow tested against Supabase Auth.
- [ ] Daraja sandbox credentials configured.
- [ ] STK Push success, cancellation, failure and timeout tested.
- [ ] Callback persistence, provider status query and duplicate callback protection tested.
- [ ] Verified deposit posting and settlement reconciliation tested.
- [ ] Daraja B2C payout integration and provider-confirmed payout reconciliation implemented.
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
