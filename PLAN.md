# BinX Release Polish Plan

## Mission
Raise BinX's usability and finish quality while preserving its own black/gold identity. Binance is a quality benchmark only; no copied brand assets or proprietary UI. This branch is a review candidate, not a production release.

## Baseline scorecard (source review only; runtime not yet available)
Scores reflect the repository and documented validation evidence at branch start. They are not visual or device-test certifications.

| Area | Baseline | Target | Evidence / reason |
|---|---:|---:|---|
| Visual design | 7 | 9 | Coherent dark/gold shell and page modules exist; consistency and live visual QA not verified. |
| Mobile | 6 | 9 | Responsive rules exist; no real phone viewport or interaction run recorded. |
| Navigation | 7 | 9 | Prior anchor audit fixed several dead ends; complete route crawl and link audit still needed. |
| Core user flows | 5 | 9 | Auth/wallet/funding foundations exist; authenticated end-to-end tests and provider sandbox tests outstanding; spot/P2P unavailable. |
| Speed | 6 | 9 | Next.js production build previously passed in CI on an earlier commit; current branch runtime/performance not measured. |
| Reliability | 5 | 9 | Financial primitives and CI suite exist; current commit has no verified build/runtime/preview evidence. |
| Security | 7 | 9 | RLS, ledger controls, private KYC design and admin AAL2 foundations; current KYC migration untested and broader security review outstanding. |
| Accessibility | 5 | 9 | Some semantic controls/focus styling; no automated or manual assistive-technology audit. |

## Deployment and safety findings
- Vercel project `binx` is Git-linked to `stecy-dev443/binX`; production branch is `main`.
- `vercel.json` disables automatic Git deployment for `main`; other branches retain Preview deployment behavior.
- GitHub Actions CI currently triggers only for pushes and pull requests targeting `main`. A PR targeting the existing feature branch does not run this workflow.
- Preview environment has the public Supabase URL/key configured according to the deployment runbook. It is not yet proven isolated from the dedicated Supabase project. Do not exercise mutating routes or seed data until isolation is verified.
- No production deploy, migration, real funds, real trades, purchase, or external message is permitted.

## Work loop
1. Improve one high-impact issue at a time.
2. Inspect source and tests; run available checks.
3. Only retain changes that preserve existing features and security.
4. Record each decision and evidence in `DECISIONS.md`.
5. Re-score only when evidence supports it; do not award 9+ based on source inspection alone.

## Current blockers
- The previous local clone attempt failed due unavailable GitHub DNS; no local app runtime is available in this session.
- Previous Vercel preview was rejected after the Hobby daily deployment allowance was exhausted. Check current quota before requesting another deployment.
- No phone/desktop screenshots or authenticated browser sessions are currently available.
- The spot engine, automated KYC provider, and P2P remain incomplete and must not be represented as working.
