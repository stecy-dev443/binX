# BinX delivery plan

## Mission
Deliver the existing BinX exchange as a polished, secure, verifiable product without rebuilding it, removing working flows, or enabling real-money activity before the required controls and approvals exist.

## Prioritized work

### P0 — Establish the real release state
- [ ] Reconcile documentation with the current implementation and actual Supabase/Vercel configuration.
- [ ] Run the repository CI checks against the current branch and inspect the deployed Preview output.
- [ ] Record external blockers separately from engineering defects; never claim a provider flow is live without an end-to-end test.

### P1 — M-Pesa deposits (Daraja STK Push)
- [ ] Audit the STK request, deposit intent, callback, status query, and ledger-posting path as one workflow.
- [ ] Verify required server-side Supabase and Daraja environment variables are present without reading or exposing secret values.
- [ ] Test sandbox success, failure, cancellation, timeout, duplicate callback, mismatched metadata, and retry/idempotency behavior.
- [ ] Fix confirmed defects and update the deposit UI/status messaging; keep live mode disabled.

### P2 — Wallet and withdrawals
- [ ] Verify wallet balances are ledger-derived and reservations are atomic/idempotent.
- [ ] Verify withdrawal request, admin MFA review, rejection release, and payout reconciliation boundaries.
- [ ] Implement B2C only when credentials, provider callback contract, and owner approvals are available; otherwise document the precise blocker.

### P3 — Exchange functionality and customer experience
- [ ] Audit each existing page and navigation path on mobile and desktop; preserve existing wallet, deposit, withdrawal, and account features.
- [ ] Verify market data is clearly labeled as external reference data, not BinX liquidity or executable quotes.
- [ ] Keep order submission disabled until matching, custody, risk, and settlement are implemented and accepted.
- [ ] Assess KYC and P2P scope against actual code and existing requirements; do not add mock or placeholder transactions.

### P4 — Release hardening
- [ ] Complete auth/RLS/admin authorization, security, accessibility, responsive, and failure-state checks.
- [ ] Run typecheck, financial tests, lint, production build, database migration tests, and Preview smoke tests.
- [ ] Update acceptance and owner-input documentation with verified outcomes.
- [ ] Keep production money movement and trading disabled until all regulatory, custody, provider, and operational gates pass.

## Session notes
- Current working branch: `feature/binx-exchange-terminal`.
- Initial inspected head: `9a2dc406d728a42dce99faefae5c891237380e37` (2026-12-16).
- `PLAN.md` did not exist at session start; this file establishes the ordered work queue.
- README and acceptance docs describe a development/preview system. Daraja source code already contains an STK initiation endpoint, callback handler, status query, and ledger RPC calls; some Daraja documentation is stale and must be reconciled.
- Owner-controlled secrets must only be entered in provider dashboards. Never request or print secret values in chat or commit them.
