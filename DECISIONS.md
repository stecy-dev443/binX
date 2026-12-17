# BinX Engineering Decisions

## 2026-12-17 — Release polish branch
- **Decision:** Start `feature/binx-release-polish` from the already committed `feature/binx-polish-review` head. The baseline is preserved; no history rewrite or production branch change.
- **Reason:** Isolate overnight polish from the prior review work and retain a clean comparison point.
- **Deployment:** Vercel production branch is `main`; `vercel.json` disables automatic deployments from `main`. Feature branches are configured for Preview, not Production. No production deploy will be initiated.
- **CI:** Existing GitHub Actions workflow only triggered on push to `main` and PRs targeting `main`. Updated it to run on pushes to the release branch, pull requests targeting any branch and manual dispatch. No production credentials are passed to CI; database tests use the local Supabase stack.
- **Preview safety:** The documented Preview environment has public Supabase URL/key configured. Isolation from real project data is not yet demonstrated. No mutating end-to-end test or preview deployment will be attempted until a safe isolated environment is confirmed.
- **Runtime evidence:** Source review is possible, but local runtime, phone/desktop screenshots and authenticated interactive tests are not available. Scores remain conservative.
- **Test finding:** Initial CI showed a failing assertion in `best price then FIFO`: the test expected the higher-priced remaining ask at index 0, even though the matcher correctly sorts the lower-priced ask first. Corrected the assertion to verify both remaining orders, their exact price priority and remaining quantities. No matcher behavior or security check was weakened. Corrected suite is in CI run #185.
- **Product integrity:** External Binance ticker/depth is public reference data only. Keep order entry disabled until BinX order persistence, atomic reservation, settlement, risk controls and approvals are verified.
- **KYC:** Keep manual exception review; automated verification is not connected. Never auto-approve without a verified identity provider and policy checks.
- **Reversible design choice:** Prefer incremental changes to existing components and tokens; do not replace the product shell or introduce new paid dependencies.
