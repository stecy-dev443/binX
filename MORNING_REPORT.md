# BinX Morning Report — 18 December 2026

**Preview URL:** Not deployed. No safe isolated preview has been verified yet.

## What to check first
1. Confirm the release branch and inspect the latest commit.
2. Review the exchange home, Markets, Trade, Assets, Discover and customer dashboard on phone and desktop.
3. Verify authentication, wallet reads, and KYC submission/review only against isolated test accounts and a disposable database.
4. Keep order placement, live payouts and production mutations disabled until their release gates pass.

## Before / after scorecard
Baseline is recorded in [PLAN.md](PLAN.md). Final scores will be updated only with test evidence. No 9/10 claim is made without runtime and device verification.

## What changed
See the commit history and [DECISIONS.md](DECISIONS.md). This report will be completed after the implementation and verification pass.

## Known problems and unverified areas
- Local runtime and device screenshots were not available at report creation.
- Preview deployment safety and current deployment quota need verification.
- Spot order persistence/API/settlement are not implemented; trading remains disabled.
- Automated KYC identity verification is not connected.
- P2P remains out of scope for this release pass.
- Authenticated mobile/desktop E2E, database isolation, provider sandbox and accessibility checks remain required.

## How to run locally
1. Install Node.js 20.9+ and npm 10+.
2. Copy `.env.example` to `.env.local`; use isolated development Supabase credentials only.
3. Run `npm ci`.
4. Run `npm run dev`.
5. Run `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build`.
6. Apply migrations only to a disposable local/development database after review.

## What still needs owner approval
- Production deployment and any production database migration.
- Live Daraja enablement, custody/liquidity, real-money trading and regulatory/compliance sign-off.
- Automated KYC vendor selection, privacy/retention/legal review.
- Any action involving real customer funds or messages.
