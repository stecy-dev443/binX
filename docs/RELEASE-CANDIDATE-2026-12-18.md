# BinX Release Candidate — 18 December 2026

## Product direction

BinX is being developed as a polished, trustworthy crypto exchange and wallet, using Binance as a quality benchmark while retaining BinX's own brand and product identity. This is a release-candidate push, not a promise that every subsystem can safely be switched on by a calendar deadline.

## Scope freeze for the first deployment

Prioritize these workstreams in this order:

1. **Exchange shell and navigation:** every visible route resolves, mobile/desktop layouts are coherent, empty/error/loading states are intentional, no dead-end controls or misleading claims.
2. **Wallet:** authenticated balances and activity; server-derived available/reserved balances; immutable double-entry ledger; deposits and withdrawals reconcile against provider evidence; no client-side balance writes.
3. **Spot trading engine:** persisted market/order/fill state; authenticated order APIs; atomic funds reservation, matching, settlement, cancellation and audit; order and trade history; internal order book clearly separated from external reference data.
4. **KYC:** customer submission and status, private evidence, exception-based review workflow, approval gates on restricted actions. Automated verification is not represented as live until a real provider is integrated and verified.
5. **Admin and operations:** role checks, MFA for sensitive review, audit trail, account/market freezes, kill switches, payment and ledger reconciliation.
6. **Release quality:** TypeScript, lint, unit/integration tests, production build, disposable-database migration tests, authenticated E2E tests, mobile/desktop checks, dependency/security checks.

## Deployment policy

- Work on `feature/binx-polish-review`; keep the live site and customer data untouched during development.
- Consolidate the release candidate into one reviewed deployment after CI and preview verification, rather than spending the daily deployment allowance on cosmetic iterations.
- Do not apply database migrations to the connected production Supabase project until they have passed against a disposable project and have a reviewed rollback/forward-fix plan.
- Do not enable real-money spot trading or advertise BinX liquidity until custody/liquidity arrangements, settlement, reconciliation, risk controls, operational monitoring and applicable Kenyan legal/regulatory obligations have been independently reviewed.
- If a release gate fails, ship the polished exchange and wallet shell with the affected risky capability clearly disabled; do not bypass the gate to meet the date.

## What "first deployment" should mean

A coherent, tested release candidate with all safe, verified work integrated. It does **not** mean all buttons are enabled regardless of readiness. The first release may include working account, wallet read models, deposit/withdrawal status, KYC submission and admin workflows while spot execution remains disabled if its financial invariants or operational approvals are not yet proven.

## Acceptance evidence required

- CI run URLs and green results for typecheck, lint, unit tests and build.
- Disposable Supabase migration and database test results.
- End-to-end evidence for signup/login, wallet balance visibility, deposit callback idempotency/reconciliation, withdrawal reservation/KYC gate/review, and KYC submission/review.
- Trading tests for matching, partial fills, FOK/IOC/GTC, self-trade prevention, concurrent orders, idempotency, reservation, cancellation races, balanced per-currency settlement and rollback.
- Mobile and desktop screenshots/test results.
- No production customer documents, balances or payment records used as test fixtures.

## Current known gaps

- Spot matching exists as a pure deterministic function, but there is no verified persisted BinX order book, order API, fill persistence or atomic spot settlement pipeline.
- Trading terminal currently shows public Binance market data/depth as reference-only and disables order entry.
- KYC customer submission and human review foundation has been added on the review branch; automated document/face/liveness verification provider is not connected.
- Runtime test/build/preview and authenticated E2E evidence remain outstanding because the repository has not been run in a local environment and Vercel preview quota was exhausted in the prior session.
