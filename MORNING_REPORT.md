# BinX Morning Report — 18 December 2026

**Preview URL:** Not deployed. No safe isolated preview has been verified.

## What to check first
1. Review the latest CI run and remaining lint failures.
2. Review the exchange home, Markets, Trade, Assets, Discover and customer dashboard on phone and desktop.
3. Verify authentication, wallet reads and KYC submission/review only against isolated test accounts and a disposable database.
4. Keep order placement, live payouts and production mutations disabled until their release gates pass.

## Before / after scores
Scores are evidence-based source-review scores, not visual certification. No 9/10 claim is made without runtime and device verification.

| Area | Before | After | Status |
|---|---:|---:|---|
| Visual design | 7 | 7 | No runtime visual comparison available |
| Mobile | 6 | 6 | No phone screenshot or device test |
| Navigation | 7 | 7 | Prior source anchor audit; full route crawl outstanding |
| Core user flows | 5 | 5 | Authenticated E2E/provider tests outstanding |
| Speed | 6 | 6 | No current performance measurement |
| Reliability | 5 | 5 | Unit tests pass; CI blocked by lint |
| Security | 7 | 7 | Source controls present; isolation and independent review outstanding |
| Accessibility | 5 | 5 | Focus styles present; no formal audit |

## What changed
- Created isolated branch `feature/binx-release-polish`.
- Added `PLAN.md`, `DECISIONS.md` and this report.
- Updated GitHub Actions so the release branch and all pull requests are covered.
- Corrected the trading-engine test's expected remaining-book ordering with stronger assertions. The matcher itself was not changed.
- Preserved BinX branding, existing features and financial safeguards.

## Test evidence
- CI run #184: npm install passed; npm audit found 0 vulnerabilities; TypeScript passed; finance tests passed 6/6; trading tests failed 1/7 due to the incorrect remaining-book assertion.
- CI run #185: npm install passed; npm audit found 0 vulnerabilities; TypeScript passed; finance tests passed 6/6; trading tests passed 7/7. ESLint failed with 17 errors and 7 warnings. The errors span auth, dashboard, discover, assets, navigation, KYC, markets and chart components. Database tests and production build were skipped after lint failed.
- No local interactive runtime, phone/desktop screenshots, preview build, authenticated E2E or browser QA was completed.

## Known problems and unverified areas
- No preview deployment URL is available for this branch.
- Preview isolation from the dedicated Supabase project has not been established; no preview deployment was attempted.
- Spot order persistence/API/atomic settlement are not implemented; trading remains disabled.
- Automated KYC identity verification is not connected.
- P2P remains out of scope for this release pass.
- Authenticated mobile/desktop E2E, disposable-database tests, provider sandbox and accessibility checks remain required.
- BinX is not certified as a production-ready exchange.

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
