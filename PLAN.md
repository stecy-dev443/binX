# BinX Release Polish Plan

## Mission
Raise BinX's usability and finish quality while preserving its own black/gold identity. Binance is a quality benchmark only; no copied brand assets or proprietary UI. This branch is a review candidate, not a production release.

## Scorecard (source review and CI evidence; runtime/device QA outstanding)
Baseline scores reflect evidence at the start of this pass. Current scores incorporate the latest verified CI and source review; they are not visual, device or authenticated-flow certifications.

| Area | Baseline | Current verified | Target | Evidence / reason |
|---|---:|---:|---:|---|
| Visual design | 7 | 7 | 9 | Coherent dark/gold shell and page modules exist; consistency and live visual QA not verified. |
| Mobile | 6 | 6 | 9 | Responsive rules exist; no real phone viewport or interaction run recorded. |
| Navigation | 7 | 7 | 9 | Prior anchor audit fixed several dead ends; complete route crawl and link audit still needed. |
| Core user flows | 5 | 5 | 9 | Auth/wallet/funding foundations exist; authenticated E2E and provider sandbox tests outstanding; spot/P2P unavailable. |
| Speed | 6 | 6 | 9 | No current performance measurement. |
| Reliability | 5 | 7 | 9 | Latest CI run passes install, audit, typecheck, unit tests, lint, local Supabase migrations/database tests and production build; runtime/device E2E remains outstanding. |
| Security | 7 | 7 | 9 | RLS, ledger controls, private KYC design and admin AAL2 foundations; KYC migration untested and broader security review outstanding. |
| Accessibility | 5 | 5 | 9 | Semantic controls and visible focus styling exist; no automated or manual assistive-technology audit. |

## Deployment and safety findings
- Vercel project `binx` is Git-linked to `stecy-dev443/binX`; production branch is `main`.
- `vercel.json` disables automatic Git deployment for `main`; other branches retain Preview deployment behavior.
- GitHub Actions now triggers on pushes to the release branch, pull requests targeting any branch and manual dispatch.
- Vercel automatically created a READY Preview for commit `f45a18e`, but it is stale relative to the latest release head and is not safe for authenticated testing: `NEXT_PUBLIC_SUPABASE_URL` is shared across Production, Preview and Development, and the BinX Supabase project has no isolated development branches. Do not sign in, submit KYC, or exercise wallet/payment/admin flows on that Preview. The latest commit has no matching Vercel Preview deployment.
- No production deploy, migration, real funds, real trades, purchase, or external message is permitted.

## Work loop and progress
1. **Preserve baseline:** started `feature/binx-release-polish` from committed `feature/binx-polish-review`.
2. **Release documentation:** added this plan, `DECISIONS.md` and `MORNING_REPORT.md`.
3. **CI coverage:** updated workflow triggers so release-branch commits run checks.
4. **Test diagnosis:** initial CI exposed an incorrect remaining-book assertion. The matcher correctly sorted remaining asks by best price; the test incorrectly expected the worse-priced ask first. Replaced the assertion with exact checks for both remaining orders, their price priority and quantities.
5. **Copy and lint cleanup:** corrected the Discover lesson apostrophe, JSX escaping and unused code. Reworked auth, KYC, staff, assets, Discover, Markets and chart state handling without disabling lint rules or deferring state updates with timers. Browser preferences now use external-store subscriptions; chart loading is derived from a request-keyed state.
6. **Latest full CI verification:** push run `#50190529074` on commit `c19fa021e13b38c954c10e20adefb84999e52b4e` passed. npm install passed; npm audit found 0 vulnerabilities; TypeScript passed; finance tests passed 6/6; trading tests passed 7/7; ESLint passed; local Supabase stack startup and migration reset passed; database tests passed; production build passed; cleanup passed.
7. **Preview safety:** Vercel's existing READY Preview is still on older commit `f45a18e692ac4769e60197d9cb39d694173c2032`. Its Preview environment shares the production Supabase URL/key, and no isolated Supabase branch exists. It is not safe for login or data-mutating tests. No production deployment or hosted migration was made.
8. **Visual/runtime QA:** no safe Preview for the latest commit, phone/desktop screenshots, authenticated E2E or browser QA are available.

## Current blockers
- Local interactive runtime and device screenshots were not completed.
- The existing Vercel Preview is stale and shares the production Supabase project; do not use it for authenticated or mutating tests.
- An isolated Supabase branch is required for safe Preview testing; branch creation is subject to Supabase cost and organization confirmation.
- Spot engine persistence/API/atomic settlement are incomplete; order entry remains disabled.
- Automated KYC provider is not connected; P2P remains out of scope.
