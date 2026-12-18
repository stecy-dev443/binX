# BinX owner setup checklist

Use this checklist after the application code is deployed to Preview. It separates actions that can be completed by engineering from actions requiring the account owner.

## A. Enter credentials in provider dashboards

- [ ] Add `SUPABASE_SERVICE_ROLE_KEY` to Vercel Preview, Production and Development. Source: [Supabase API keys](https://supabase.com/dashboard/project/glzxngqjdszdvlvuqfob/settings/api-keys). Never share the value in chat.
- [ ] Create a Daraja sandbox app.
- [ ] Add `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, `DARAJA_SHORTCODE`, `DARAJA_PASSKEY` to Vercel Preview.
- [ ] Set `DARAJA_ENVIRONMENT=sandbox` and `DARAJA_LIVE_ENABLED=false`.
- [ ] Set `DARAJA_CALLBACK_URL` to the exact Preview HTTPS URL plus `/api/webhooks/daraja`, and register that URL in Daraja.
- [ ] Redeploy Preview after changing environment variables.

## B. Domain

- [ ] Confirm whether BinX owns `binx.com`.
- [ ] If not owned, register a domain after checking availability.
- [ ] Add the domain in Vercel and apply the exact DNS records shown there.
- [ ] After domain verification, update Supabase Auth site URL and allowed redirect URLs.

## C. Owner decisions and evidence

- [ ] Legal entity and countries of operation.
- [ ] Legal/regulatory advice and required authorizations.
- [ ] KYC/AML and sanctions-screening provider/process.
- [ ] Customer support contact and complaint/dispute process.
- [ ] Approved currencies, crypto assets, networks and supported pairs.
- [ ] Approved transaction limits, fees and withdrawal policy.
- [ ] Safeguarded settlement account and reconciliation owner.
- [ ] Custody provider, key-management and recovery controls.
- [ ] Liquidity/execution arrangements.
- [ ] Terms of service, privacy notice, risk disclosures and customer onboarding rules.

## D. Engineering verification after credentials are entered

- [ ] Confirm Supabase server credentials are present without exposing their value.
- [ ] Verify registration, email confirmation, sign-in, sign-out and session refresh.
- [ ] Verify customer data isolation and administrator MFA/AAL2.
- [ ] Run sandbox M-Pesa success, failure, cancellation, timeout and duplicate-callback tests.
- [ ] Verify ledger postings and reconciliation.
- [ ] Complete security review, backup/restore test and operational monitoring.
- [ ] Complete matching engine, custody, deposits, withdrawals and settlement acceptance tests before enabling trading.

## E. Release switches

Keep all switches false until the corresponding capability is complete and approved:

- `DARAJA_LIVE_ENABLED=false`
- `BINX_TRADING_ENABLED=false`
- `BINX_CRYPTO_DEPOSITS_ENABLED=false`
- `BINX_CRYPTO_WITHDRAWALS_ENABLED=false`

A successful deployment is not approval to accept customer funds.
