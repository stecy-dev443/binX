# BinX Release Polish Plan

## Mission
Raise BinX's usability and finish quality while preserving its own black/gold identity. Binance is a quality benchmark only; no copied brand assets or proprietary UI. This branch is a review candidate, not a production release.

## Baseline scorecard (source review only; runtime not yet available)
Scores reflect the repository and documented validation evidence at branch start. They are not visual or device-test certifications.

| Area | Baseline | Current verified | Target | Evidence / reason |
|---|---:|---:|---:|---|
| Visual design | 7 | 7 | 9 | Coherent dark/gold shell and page modules exist; consistency and live visual QA not verified. |
| Mobile | 6 | 6 | 9 | Responsive rules exist; no real phone viewport or interaction run recorded. |
| Navigation | 7 | 7 | 9 | Prior anchor audit fixed several dead ends; complete route crawl and link audit still needed. |
| Core user flows | 5 | 5 | 9 | Auth/wallet/funding foundations exist; authenticated E2E and provider sandbox tests outstanding; spot/P2P unavailable. |
| Speed | 6 | 6 | 9 | No current performance measurement. |
| Reliability | 5 | 5 | 9 | TypeScript and unit tests pass in CI; lint fails on 17 errors and 7 warnings, so database tests and build were skipped. |
| Security | 7 | 7 | 9 | RLS, ledger controls, private KYC design and admin AAL2 foundations; KYC migration untested and broader security review outstanding. |
| Accessibility | 5 | 5 | 9 | Semantic controls and visible focus styling exist; no automated or manual assistive-technology audit. |

## Deployment and safety findings
- Vercel project `binx` is Git-linked to `stecy-dev443/binX`; production branch is `main`.
- `vercel.json` disables automatic Git deployment for `main`; other branches retain Preview deployment behavior.
- GitHub Actions now triggers on pushes to the release branch, pull requests targeting any branch and manual dispatch.
- Vercel returned no deployment for `feature/binx-release-polish`. The current Preview environment has the public Supabase URL/key configured per the runbook; isolation from the dedicated Supabase project is not proven. No preview was requested.
- No production deploy, migration, real funds, real trades, purchase, or external message is permitted.

## Work loop and progress
1. **Preserve baseline:** started `feature/binx-release-polish` from committed `feature/binx-polish-review`.
2. **Release documentation:** added this plan, `DECISIONS.md` and `MORNING_REPORT.md`.
3. **CI coverage:** updated workflow triggers so release-branch commits run checks.
4. **Test diagnosis:** initial CI exposed an incorrect remaining-book assertion. The matcher correctly sorted remaining asks by best price; the test incorrectly expected the worse-priced ask first. Replaced the assertion with exact checks for both remaining orders, their price priority and quantities.
5. **Verified checks in CI run #185:** npm install passed; npm audit found 0 vulnerabilities; TypeScript passed; finance tests passed 6/6; trading tests passed 7/7.
6. **Outstanding CI blocker:** ESLint failed with 17 errors and 7 warnings across auth, dashboard, discover, assets, navigation, KYC, markets and chart components. Most errors concern state updates in effects; the chart also mutates a ref during render. Database tests and production build were skipped because the workflow stops after lint failure. No lint rule was disabled.
7. **Targeted copy correction:** corrected an HTML entity embedded in the Discover lesson JavaScript string (commit `d243489`); this prevents literal `&apos;` text from appearing in the lesson.
8. **Visual/runtime QA:** not completed; no preview deployment or phone/desktop screenshots available. The GitHub Actions API returned no run for the latest commit when checked, so no new CI pass is established.

## Current blockers
- Local interactive runtime and device screenshots were not available in this session.
- No preview deployment URL exists for this branch; the previous preview attempt hit the Hobby deployment allowance.
- Preview database isolation is not demonstrated; no preview was requested.
- Spot engine persistence/API/atomic settlement are incomplete; order entry remains disabled.
- Automated KYC provider is not connected; P2P remains out of scope.
