# BinX Engineering Decisions

## 2026-12-17 — Release polish branch
- **Decision:** Start `feature/binx-release-polish` from the already committed `feature/binx-polish-review` head. The baseline is preserved; no history rewrite or production branch change.
- **Deployment:** Vercel production branch is `main`; `vercel.json` disables automatic Git deployments from `main`. Feature branches are configured for Preview, not Production. No production deploy will be initiated.
- **CI:** Expanded workflow triggers to release-branch pushes, all pull requests and manual dispatch. CI database tests use a local Supabase stack, not the connected hosted project.
- **Preview safety:** Preview has the public Supabase URL/key configured. Isolation from real project data is not demonstrated. No preview deployment or mutating E2E test will be attempted until isolation is verified.
- **Test finding:** CI run #184 found a flawed assertion in `best price then FIFO`: it expected a higher-priced remaining ask at index 0 although the matcher correctly sorted the lower-priced ask first. Strengthened the assertion to verify both remaining orders, exact price priority and quantities. No matcher behavior or test coverage was weakened.
- **CI run #185:** npm install passed; npm audit reported 0 vulnerabilities; TypeScript passed; finance tests passed 6/6; trading tests passed 7/7. ESLint then failed with 17 errors and 7 warnings across eight source files. Most concern synchronous state updates from effects; `trading-chart.tsx` also writes a ref during render. Database tests and production build were skipped. Do not disable lint rules or use timing hacks; refactor each affected component deliberately and rerun.
- **Product integrity:** External Binance ticker/depth is public reference data only. Keep order entry disabled until BinX order persistence, atomic reservation, settlement, risk controls and approvals are verified.
- **KYC:** Keep manual exception review; automated verification is not connected. Never auto-approve without a verified identity provider and policy checks.
- **Reversible design choice:** Prefer incremental changes to existing components and tokens; do not replace the product shell or introduce new paid dependencies.

## 2026-12-18 — Follow-up verification
- **Discover copy correction:** Replaced an HTML entity inside a JavaScript lesson string with a normal apostrophe. HTML entities are decoded in JSX text, but not inside ordinary JavaScript strings; leaving it encoded would display the literal `&apos;` to users. Commit `d243489`.
- **Verification:** The GitHub Actions API returned no push or pull-request workflow run for `d243489` at the time of the check. Do not treat this change or the current branch head as CI-passing. Vercel also returned no Preview deployment for this branch.
- **No release claim:** The previous CI lint failures remain the last verified full-suite result. No runtime or device QA is claimed.
