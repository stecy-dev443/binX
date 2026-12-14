# BinX acceptance checklist

## Current baseline
- [x] Repository inspected; no existing files were present.
- [x] Initial project foundation committed.
- [x] Development-only public page clearly labels disabled financial activity.
- [x] Health endpoint added.
- [x] Secrets template excludes actual credentials.
- [ ] Install dependencies and run typecheck/lint/build.
- [ ] Verify deployment preview.

## Financial acceptance — not yet implemented
- [ ] Ledger posts balanced entries per currency atomically.
- [ ] No direct client balance mutation.
- [ ] Duplicate provider callback cannot double-credit.
- [ ] Failed/cancelled payment never credits a wallet.
- [ ] Conversion quote is sourced, timestamped, fee-disclosed and expiry-checked.
- [ ] Withdrawal reserves funds atomically.
- [ ] Rejection releases reserved funds exactly once.
- [ ] Approval is role-protected and audited.
- [ ] Payout marked complete only after provider verification.
- [ ] Ledger liabilities reconcile to safeguarded cash/assets.

## External gates
- [ ] Kenyan legal/regulatory review and required authorizations.
- [ ] Business M-Pesa Daraja sandbox and production onboarding.
- [ ] Settlement account and reconciliation evidence.
- [ ] Custody/liquidity arrangements for every offered asset.
- [ ] KYC/AML and sanctions-screening providers/processes.
- [ ] Production secrets and monitored deployment environment.
