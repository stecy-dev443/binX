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
| Core user flows | 5 | 5 | 9 | Auth/wallet/funding foundations exist; authenticated end-to-end tests and provider sandbox tests outstanding; spot/P2P unavailable. |
| Speed | 6 | 6 | 9 | Prior CI build on an earlier commit; current performance not measured. |
| Reliability | 5 | 5 | 9 | Financial primitives and CI suite exist; current complete CI run pending after correcting a flawed assertion in the trading matcher test. |
| Security | 7 | 7 | 9 | RLS, ledger controls, private KYC design and admin AAL2 foundations; current KYC migration untested and broader security review outstanding. |
| Accessibility | 5 | 5 | 9 | Semantic controls and visible focus styling exist; no automated or manual assistive-technology audit. |

## Deployment and safety findings
- Vercel project `binx` is Git-linked to `stecy-dev443/binX`; production branch is `main`.
- `vercel.json` disables automatic Git deployment for `main`; other branches retain Preview deployment behavior.
- GitHub Actions originally ran only for pushes and pull requests targeting `main`. The release branch now has CI triggers for its own pushes, all pull requests and manual dispatch.
- Vercel Preview environment has the public Supabase URL/key configured according to the deployment runbook. It is not yet proven isolated from the dedicated Supabase project. Do not exercise mutating routes or seed data until isolation is verified.
- No production deploy, migration, real funds, real trades, purchase, or external message is permitted.

## Work loop and progress
1. **Preserve baseline:** started `feature/binx-release-polish` from committed `feature/binx-polish-review`.
2. **Release documentation:** added this plan, `DECISIONS.md` and `MORNING_REPORT.md`.
3. **CI coverage:** updated workflow triggers so release-branch commits run checks.
4. **Test diagnosis:** initial CI exposed an incorrect remaining-book assertion. The matcher correctly sorted remaining asks by best price; the test incorrectly expected the worse-priced ask first. Replaced the weak single-element assertion with an exact two-level price/quantity assertion. The corrected test is being re-run in CI.
5. **Visual/runtime QA:** not yet completed; no preview deployment or phone/desktop screenshots available.

## Current blockers
- No local app runtime was available in this session; source review does not substitute for running the app.
- Vercel returned no deployment for the release branch. The previous preview attempt hit the Hobby daily deployment allowance; no new deployment has been requested.
- Preview data isolation is not demonstrated; do not deploy to a preview that could touch the shared Supabase project.
- No phone/desktop screenshots or authenticated browser sessions are available.
- The spot engine, automated KYC provider, and P2P remain incomplete and must not be represented as working.
