# BinX acceptance checklist

Last reviewed: 18 December 2026.

## Source and CI verification

- [x] Next.js 16 / TypeScript application foundation and locked npm dependencies.
- [x] Responsive BinX customer experience and exchange terminal source.
- [x] Email/password Auth flow, confirmation callback, protected account centre and sign-out implemented.
- [x] Wallet opening and ledger-derived balance read paths implemented.
- [x] Exact minor-unit financial arithmetic and double-entry journal controls implemented.
- [x] Wallet reservations, withdrawal request flow and admin review foundation implemented.
- [x] MFA-protected KES withdrawal fee configuration is available to authorized administrators; customer submission is disabled until the audited fee schedule is enabled.
- [x] Customer withdrawal UI displays fee availability and prevents submission when the fee schedule is unavailable or disabled.
- [x] Admin finance actions protected by staff authority and AAL2/TOTP checks in source.
- [x] Daraja OAuth, STK Push, STK Query, callback token validation, callback correlation and verified-deposit posting path implemented.
- [x] STK unknown-outcome handling prevents unsafe blind retry and false failure.
- [x] Customer deposit form locks pending intents and supports explicit status checks.
- [x] KYC submission/review source and private storage foundation exist; hosted submission migration/RPCs are missing, so the workflow is NOT operational.
- [x] Fail-closed BINX_KYC_WORKFLOW_ENABLED gate hides customer uploads and pauses admin review by default; unit tests cover the default-off behavior. Automated identity provider is not connected.
- [x] Staff invitation/authority foundation implemented. Transactional email outbox is not integrated into the release branch.
- [x] Public market/reference data clearly distinguished from BinX liquidity and executable prices.
- [x] Fifteen migrations recorded in hosted Supabase history; migration reconciliation found two hosted-only and two release-only migration entries (see Deployment runbook).
- [x] Hosted Supabase project last checked ACTIVE_HEALTHY.
- [x] Latest inspected release-branch GitHub Actions PR run #344 passed dependency installation, npm audit at the configured high-severity threshold, TypeScript, unit tests, ESLint, local Supabase startup, migration reset, database tests, Next.js production build and cleanup.

## Hosted integration and customer-flow verification — outstanding

- [ ] Confirm SUPABASE_SERVICE_ROLE_KEY is populated and valid in the intended Vercel test environment; never expose or print its value.
- [ ] Test Supabase registration, email confirmation, sign-in, sign-out and session refresh with isolated test identities.
- [ ] Verify customer RLS isolation, staff role separation, staff invitation and admin AAL2/TOTP against isolated hosted identities.
- [ ] Configure and verify Daraja sandbox consumer credentials, shortcode, passkey and callback token.
- [ ] Deploy the current callback implementation to a public HTTPS host reachable by Safaricom without interactive SSO.
- [ ] Test STK success, cancellation, failure, timeout, duplicate callback, invalid token and mismatched metadata.
- [ ] Verify provider-confirmed payment event, balanced KES journal entry and wallet balance after sandbox payment.
- [ ] Define and test audited support reconciliation for STK requests whose provider response is lost before CheckoutRequestID is stored.
- [ ] Implement and test Daraja B2C payout initiation/result callbacks before any approved withdrawal can be paid automatically.
- [ ] Verify withdrawal reservation races, rejection/cancellation release, approval and payout reconciliation.
- [ ] Complete manual responsive browser QA on current code using an isolated test database.
- [ ] Reconcile the 15-entry hosted migration history with the 15 release-branch migration files before any further hosted schema changes.
- [ ] Apply and verify the KYC submission migration only after isolated database testing; until then, keep BINX_KYC_WORKFLOW_ENABLED=false.
- [ ] Decide whether transactional email outbox work from its separate feature branch belongs in the release scope; do not treat the hosted outbox table alone as an integrated feature.

## Product capabilities not yet implemented

- [ ] Persistent spot order placement/cancellation, matching, fees, risk checks and atomic settlement.
- [ ] Custody, crypto deposit/withdrawal and reconciliation for each supported network.
- [ ] P2P escrow, dispute handling, release controls and settlement.
- [ ] Approved automated KYC/AML and sanctions provider; current KYC cases require manual review.
- [ ] Cross-currency customer conversions with approved executable quotes and fee accounting.
- [ ] Full customer support, complaints and operational monitoring.

## Production gates

- [ ] Kenyan legal/regulatory review and required authorizations for the exact activities offered.
- [ ] Safaricom production onboarding and approval.
- [ ] Verified safeguarded settlement accounts, reserves and reconciliation.
- [ ] Custody and liquidity arrangements for every offered asset.
- [ ] KYC/AML, sanctions screening, customer support and dispute processes.
- [ ] Owner-approved fees, limits, supported assets, terms and withdrawal policies.
- [ ] Independent security review, penetration test, backup/restore and incident-response tests.
- [ ] Production secrets and monitored deployment environment.
- [ ] Public financial activity explicitly enabled only after every required gate passes.

## Release safety

- Keep DARAJA_ENVIRONMENT=sandbox and DARAJA_LIVE_ENABLED=false.
- Keep spot order submission disabled; no persistent matching/settlement engine is available.
- Keep P2P unavailable; a preview destination is not a marketplace.
- Do not treat a READY Vercel deployment or passing CI as proof of provider, financial, legal or production readiness.
- Do not run authenticated or data-mutating tests on the current Preview while it shares the hosted Supabase project.


## Confirmed hosted migration drift

The hosted migration history and current release-branch migration directory each contain 15 entries, but only 13 versions/names match exactly. Two repository migrations (KYC submission and spot trading foundation) are not applied. Two hosted migrations (Daraja failure-timestamp correction and transactional email outbox) are not present in the release branch. Related same-name SQL files exist on separate branches with different migration versions; exact SQL equality has not been established.

The hosted kyc_cases table lacks the four columns added by the KYC submission migration, and generated hosted database types do not expose submit_kyc_case or review_kyc_case. KYC submission is therefore blocked in the hosted environment. The hosted database also contains email_delivery_events and its claim/finish functions, but the release branch has no corresponding email worker. No hosted schema change was made during this audit.
