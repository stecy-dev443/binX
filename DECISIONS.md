# BinX Engineering Decisions

## 2026-12-17 — Release polish branch
- **Decision:** Start `feature/binx-release-polish` from the already committed `feature/binx-polish-review` head. The baseline is preserved; no history rewrite or production branch change.
- **Reason:** Isolate overnight polish from the prior review work and retain a clean comparison point.
- **Deployment:** Vercel production branch is `main`; `vercel.json` disables automatic deployments from `main`. Feature branches are configured for Preview, not Production. No production deploy will be initiated.
- **CI:** Existing GitHub Actions workflow only triggers on push to `main` and PRs targeting `main`. Do not claim feature-branch CI passed unless a separate run is triggered safely.
- **Preview safety:** The documented Preview environment has public Supabase URL/key configured. Isolation from real project data is not yet demonstrated. No mutating end-to-end test or preview deployment will be attempted until a safe isolated environment is confirmed.
- **Runtime evidence:** Source review is possible, but local runtime, phone/desktop screenshots and authenticated interactive tests are not available yet. Scores remain conservative.
- **Product integrity:** External Binance ticker/depth is public reference data only. Keep order entry disabled until BinX order persistence, atomic reservation, settlement, risk controls and approvals are verified.
- **KYC:** Keep manual exception review; automated verification is not connected. Never auto-approve without a verified identity provider and policy checks.
- **Reversible design choice:** Prefer incremental changes to existing components and tokens; do not replace the product shell or introduce new paid dependencies.
