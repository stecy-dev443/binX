# BinX Morning Report — 18 December 2026

**Preview URL — DO NOT USE FOR ACCOUNT OR TRANSACTION TESTING:** https://binx-6ob885px6-voss13.vercel.app  
**Deployment state:** Vercel READY, but stale at commit `f45a18e`; latest source commit `c19fa021e13b38c954c10e20adefb84999e52b4e` has no matching Preview deployment. The existing Preview shares the production Supabase URL across Production, Preview and Development. No isolated BinX Supabase branch exists.

## What to check first
1. Review [draft PR #5](https://github.com/stecy-dev443/binX/pull/5). It targets `feature/binx-polish-review`, not `main`.
2. Confirm production remains on `main`; no production deployment or hosted migration was made.
3. Do not sign in or submit KYC, wallet, payment, admin or other data-changing requests on the existing Preview.
4. Review the latest successful [GitHub Actions run #50190529074](https://github.com/stecy-dev443/binX/actions/runs/50190529074).
5. Phone/desktop screenshots and authenticated E2E still require a genuinely isolated Preview database.

## Before / after scores
Scores are evidence-based and are not visual certification. Reliability improved after the complete CI pipeline passed. No 9/10 claim is made without runtime and device verification.

| Area | Before | Current verified | Status |
|---|---:|---:|---|
| Visual design | 7 | 7 | No runtime visual comparison or screenshots |
| Mobile | 6 | 6 | No phone viewport or device test |
| Navigation | 7 | 7 | Prior source anchor audit; full route crawl outstanding |
| Core user flows | 5 | 5 | Authenticated E2E/provider tests outstanding; spot/P2P unavailable |
| Speed | 6 | 6 | No current performance measurement |
| Reliability | 5 | 7 | Latest full CI pipeline passed, including database tests and build |
| Security | 7 | 7 | Source controls present; Preview shares production Supabase; independent review outstanding |
| Accessibility | 5 | 5 | Focus styles present; no formal assistive-technology audit |

## What changed
- Preserved the release branch `feature/binx-release-polish` and draft PR #5; no merge to `main`.
- Corrected the trading-engine test's expected remaining-book ordering with stronger assertions. Matcher behavior was not changed.
- Corrected JSX escaping, unused imports/code and the Discover lesson apostrophe.
- Refactored auth, KYC, staff, assets, Discover, Markets and chart state handling to remove React effect lint failures without disabling rules or using timer-based state workarounds.
- Browser preferences and progress now use external-store subscriptions to avoid hydration mismatch and effect-driven state updates.
- Chart request/loading state is keyed to the selected symbol, interval and refresh request; render-time ref mutation was removed.
- Updated `PLAN.md`, `DECISIONS.md` and this report with verified CI and deployment-safety findings.

## Test evidence
Latest full push CI: [run #50190529074](https://github.com/stecy-dev443/binX/actions/runs/50190529074), commit `c19fa021e13b38c954c10e20adefb84999e52b4e`.

- `npm ci`: passed.
- `npm audit --audit-level=high`: passed; 0 vulnerabilities.
- TypeScript: passed.
- Finance tests: 6/6 passed.
- Trading-engine tests: 7/7 passed.
- ESLint: passed.
- Local Supabase stack startup: passed.
- Local `supabase db reset --no-seed`: passed.
- Local `supabase test db`: passed.
- `npm run build`: passed.
- Local Supabase cleanup: passed.

These are CI results against a disposable local Supabase stack, not the hosted customer database.

## Known problems and unverified areas
- Vercel's READY Preview is stale at commit `f45a18e`, not the latest source commit.
- The Preview environment inherits the same `NEXT_PUBLIC_SUPABASE_URL` for Production, Preview and Development. The BinX Supabase project currently has no isolated development branch. Treat the existing Preview as unsafe for authenticated or mutating tests.
- A separate Supabase branch is required before safe browser QA. Supabase requires organization selection and explicit approval of any quoted recurring cost before branch creation.
- No phone/desktop screenshots, visual comparison, route crawl, authenticated E2E or provider sandbox testing were completed.
- Spot order persistence/API/atomic settlement are not implemented; order entry remains disabled.
- Automated KYC identity verification is not connected; manual review remains required.
- P2P remains out of scope.
- BinX is not certified as a production-ready exchange.

## How to run locally
1. Install Node.js 20.9+ and npm 10+.
2. Copy `.env.example` to `.env.local`; use isolated development Supabase credentials only.
3. Run `npm ci`.
4. Run `npm run dev`.
5. Run `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build`.
6. Apply migrations only to a disposable local/development database after review.

## What still needs owner approval
- Select/confirm the Supabase organization for an isolated Preview branch and approve its quoted cost if nonzero.
- Production deployment and any production database migration.
- Live Daraja enablement, custody/liquidity, real-money trading and regulatory/compliance sign-off.
- Automated KYC vendor selection, privacy/retention/legal review.
- Any action involving real customer funds or messages.


## 2026-12-19 — Independent demo position rows

- Replaced the one-row-per-symbol aggregation in the customer trading terminal with a deterministic fill replay that preserves each buy fill as its own position, keyed by its trade ID.
- Sell fills reduce the oldest open position for the same symbol (FIFO); remaining entries keep their own entry price and unrealised P&L. Invalid fills and fully closed positions are excluded.
- Added focused regression tests for separate entries, FIFO partial closes, symbol isolation and invalid/closed fills; added the suite to `npm test`.
- This changes only the clearly labelled paper-trading position display. It does not enable real spot execution, alter balances, create liquidity, or change production controls.
- Commit sequence: `2fcb3da` position derivation; `0bb60c1` terminal integration; `9d9755d` tests; `18c7945` test script.
- CI result: pending at time of this update. No local runtime test or deployment is claimed.
