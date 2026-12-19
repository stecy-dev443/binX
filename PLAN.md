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


## 2026-12-18 — Wallet regression audit and restoration

### Goal
Restore the richer wallet experience without regressing the newer financial controls or reintroducing the React lint failures fixed on the release branch.

### Findings
- The richer UI exists on `feature/binx-wallet-experience`: total-balance overview, hide/show balance, Deposit and Withdraw quick actions, Exchange converter, Earn information panel, modal funding workflow and asset list.
- The release branch had replaced that layout with a simpler Assets page. The deposit and withdrawal components themselves were still present; the richer navigation and wallet presentation were not.
- No `advance` workflow was found in the wallet-experience branch. Do not present an advance product as available until its requirements and implementation are identified.
- The BinX hosted Supabase project currently has the wallet and deposit tables, but its table inventory contains no `trading_orders` or `trading_fills`; the spot foundation migration on the release branch is not applied to that hosted database.
- Hosted table inventory shows one wallet account and five deposit intents, but zero journal entries. This is not evidence that any deposit was successfully credited.
- Vercel environment inspection confirms `SUPABASE_SERVICE_ROLE_KEY` is empty for Production, Preview and Development. Daraja credentials and callback URL are also empty. The server admin client therefore cannot execute wallet RPCs, and STK push cannot authenticate to Daraja.
- The connected Supabase project does not expose its service-role secret through the available project tools. Do not attempt to infer, expose or replace it with the publishable key.

### Change made
- Commit `9e15003bfeb891366d77ea6a3c5a73a02632c0ad` restores the richer wallet overview, hide/show balance control, Deposit/Withdraw modal, Exchange section and Earn information panel in `src/components/assets-workspace.tsx`.
- Kept the release branch's `useSyncExternalStore` display-currency subscription and asynchronous wallet loader rather than copying the older effect-driven state implementation.
- Reused the current DepositForm and WithdrawalPanel; did not add simulated credits, fake payouts or an unimplemented advance feature.

### Verification status
- GitHub Actions returned no push or pull-request workflow run for commit `9e15003bfeb891366d77ea6a3c5a73a02632c0ad`.
- The prior full CI pass on `c19fa021e13b38c954c10e20adefb84999e52b4e` does not verify this new commit.
- A local repository clone could not be performed because the execution environment could not resolve `github.com`.
- No deployment or production database mutation was made.
- **Task status: NOT DONE** — source restoration is committed, but build, lint, tests and runtime verification on this commit remain outstanding.

### Updated priority
1. Restore/verify the missing server-side Supabase credential through the project owner's secure Supabase/Vercel settings; never substitute a publishable key.
2. Obtain a runnable isolated test environment and run the complete CI suite against the wallet restoration commit.
3. Verify the M-Pesa STK callback, provider status query, idempotent ledger credit and customer balance end to end in Daraja sandbox.
4. Restore the remaining wallet dashboard navigation only after the current Assets workspace passes checks; preserve the existing wallet controls.
5. Implement persistent spot order entry and atomic settlement only after isolated database tests and risk controls are complete.
6. Connect an approved KYC provider before enabling automated decisions; keep exception review manual.
7. Keep P2P disabled until escrow, dispute and release safeguards are implemented and tested.


### Follow-up CI diagnosis
- Wallet UI restoration commit `9e15003` passed dependency installation, audit, TypeScript and unit tests, then failed ESLint because its initial load called a state-updating callback from an effect.
- Commit `70c1286` moved the initial fetch into an asynchronous promise subscription. CI confirmed install, audit, TypeScript and unit tests passed, but ESLint still found a second, duplicate `useEffect(() => loadWallets())` left below the new subscription.
- Commit `5231630` removes that duplicate effect. The next CI result is pending; no success claim is made.
- Vercel's status check for these branch commits is failing with `build-rate-limit`. Do not trigger another deployment until the limit clears.


### Latest check — 18 December 2026
- Corrected wallet UI commit: `5231630571e86dd864aa5447d446735a6325fd0f`.
- CI run #277: install, audit, TypeScript, unit tests, ESLint and Supabase CLI setup have passed. The local Supabase stack startup step is still running; migration reset, database tests and production build have not yet run. Full CI is therefore **pending**, not passed.
- Vercel build check remains blocked by the account's build-rate limit. No deployment was attempted.
- Wallet service remains non-operational in hosted environments until the missing service-role secret is configured securely. Daraja STK remains non-operational until the sandbox credentials and callback URL are configured.
- No customer funds were moved, no hosted migration was applied, and no production deployment was made.


## 2026-12-18 — Daraja callback integrity hardening

### Goal
Prevent unauthenticated or mis-correlated payment callbacks from changing a customer's deposit state or causing a false wallet credit.

### Changes
- Added constant-time comparison for a shared Daraja callback token.
- STK configuration now requires `DARAJA_CALLBACK_TOKEN` and requires the HTTPS callback URL to carry the same `token` query parameter. Readiness reports an invalid callback URL rather than claiming configuration is complete.
- The webhook rejects callbacks without the configured token before parsing or touching payment state.
- The webhook now checks the stored `MerchantRequestID` against the callback before recording callback metadata, querying Daraja, or marking an intent failed.
- Duplicate callbacks for reconciled deposits are acknowledged without another provider query; callbacks for non-submitted intents do not mutate state.
- Added unit coverage for valid, invalid, missing and unconfigured callback tokens.

### Commits
- `9b343c7` — require authenticated Daraja callback URL.
- `d974fd4` — authenticate and correlate callbacks.
- `f8692d0` — callback-token unit tests.

### Verification
- The previous wallet restoration CI run #277 completed successfully: install, audit, typecheck, unit tests, lint, local Supabase startup, migration reset, database tests and production build all passed.
- CI for the Daraja hardening commit is running as #288. No result claimed yet.
- No Vercel deployment or live/sandbox payment request was made.
- Hosted Daraja and Supabase credentials remain unconfigured; end-to-end payment verification is still blocked.

### Required deployment configuration (not set)
- `DARAJA_CALLBACK_TOKEN`: a high-entropy random secret.
- `DARAJA_CALLBACK_URL`: the public HTTPS webhook URL with `?token=<same-secret>`.
- Existing Daraja sandbox credentials and `SUPABASE_SERVICE_ROLE_KEY` are still required. Do not enable live mode without Safaricom production approval.


### Verification update
- Wallet restoration commit `5231630` CI run #277 completed successfully, including local Supabase migrations, database tests and production build.
- Daraja hardening commit `d974fd4` CI run #288: dependency install, audit, typecheck, unit tests and ESLint have passed. Local Supabase startup is still running; database reset/tests and production build remain pending.

## Next priority — hosted wallet credentials (blocked)
### Goal
Restore the server-side wallet API without exposing secrets or weakening Supabase security.

### Three checks attempted
1. Inspected all Vercel environment targets: `SUPABASE_SERVICE_ROLE_KEY` is absent/empty in Production, Preview and Development.
2. Queried the connected BinX Supabase project details and project status: project is healthy, but the project-details response does not expose the service-role secret.
3. Inspected the available Supabase key tools: the connector exposes publishable keys only, not the privileged service-role secret.

### Decision
- Do not substitute the publishable/anon key for the service-role key.
- Do not create a fake secret or guess a key.
- Do not write any secret into GitHub or chat.
- This task requires the project owner to securely set the Supabase service-role secret in Vercel's encrypted environment settings. Until then, wallet API end-to-end tests are blocked.

## Spot trading — source audit
### Goal
Determine whether the current trading terminal can safely accept and settle customer orders.

### Findings
- `/trade` explicitly labels the terminal as Preview and orders disabled.
- `src/lib/trading/matching-engine.ts` contains a deterministic in-memory price/time-priority core only; its own contract requires callers to reserve funds and persist fills/book state transactionally.
- The only market API found is read-only public ticker data. No order placement, cancellation, order book persistence or settlement API route exists under `src/app/api`.
- The spot migration creates market/risk/order/fill/event tables and RLS, but deliberately creates no execution functions and leaves trading controls disabled.
- Therefore no customer order can currently be submitted, persisted, matched or settled. Do not enable the Buy/Sell buttons or remove the disabled state.
- The hosted Supabase project has not received this spot migration; the existing preview database is not isolated from production.

### Decision
- Do not wire the in-memory matcher directly to a client route or use non-transactional multi-step wallet writes.
- Before enabling execution, implement and test a single database-transaction boundary for order acceptance, balance reservation, price/time matching, fill creation, fee posting, balance settlement, cancellation release, idempotency, self-trade prevention, risk limits and kill-switch checks.
- Apply/test schema only in an isolated Supabase branch; branch cost/approval must be checked before creation.

### CI closure — Daraja callback hardening
- **Goal:** verify that callback-authentication and merchant-request correlation changes are safe to retain.
- GitHub Actions run #288 (`50207393191`) completed with conclusion **success**.
- Verified every job step: npm install, npm audit, TypeScript, unit tests, ESLint, Supabase CLI, local Supabase startup, migration reset, database tests, production build and cleanup all passed.
- This closes the code-level CI task. It does **not** prove live/sandbox STK end-to-end operation; hosted Daraja credentials, callback token/URL and Supabase service-role key remain unconfigured.
- No deployment or hosted database mutation was performed.
- **Task status: DONE (CI/code verification); payment integration remains BLOCKED.**

## KYC workflow audit — 18 December 2026
- **Goal:** establish whether the current KYC implementation can safely deliver the requested semi-automatic verification and correct any verified customer-facing validation mismatch.
- Source review: customer submissions require authentication, validate adult DOB and file signatures, store documents in a private bucket, and submit through a service-role-only RPC. The admin queue requires an active privileged staff role and AAL2; decisions are audited through a database RPC.
- Automation is not implemented: the submission RPC explicitly resets `automation_status` to `not_configured`; no verification provider integration or configured provider credentials were found in the inspected KYC route/migrations. Cases therefore require manual review. Do not auto-approve or imply identity verification occurred.
- Corrected the selfie upload error text in `src/app/api/kyc/route.ts` from 10 MB to 2 MB to match the actual server-side validation (`MAX_FILE_BYTES`). Commit: `02693f8e959c30588092969f334adfe3a0912882`.
- CI for this small copy correction is not yet verified. The task is **partially complete**: the mismatch is corrected; end-to-end KYC remains blocked on the service-role key, an approved provider, provider credentials, and isolated hosted testing.
- No identity documents were accessed, no KYC decision was made, and no hosted migration or deployment was performed.
### KYC client/server limit consistency follow-up
- **Goal:** make the upload limit consistent at every customer-facing validation point.
- A second source check found the KYC form still advertised a 10 MB selfie limit while the API accepts at most 2 MB. Updated the form helper text to 2 MB in commit `ced32ab28dd96f8ad03a66e78b15f340ccda4a83`.
- This is a copy/validation-consistency correction only. It does not connect an automated identity provider or change review decisions.
- CI run #296 for the API message correction is still running at last check; this newer UI correction requires its own CI completion. No deployment or hosted KYC action performed.

## 2026-12-18 — KYC upload-limit CI closure
- **Goal:** verify the server and customer form consistently communicate the actual 2 MB selfie limit without changing KYC decisions or validation.
- API error-message correction commit `02693f8e959c30588092969f334adfe3a0912882`: CI run #296 completed successfully. npm install, audit, TypeScript, unit tests, ESLint, Supabase startup, migration reset, database tests, production build and cleanup all passed.
- Form helper-text correction commit `ced32ab28dd96f8ad03a66e78b15f340ccda4a83`: CI run #300 completed successfully with the same full set of checks.
- Current release branch head `57e57be56585c4e42ed18bf170505d36e2828d17`: CI run #302 completed successfully with all checks, including migration reset, database tests and production build.
- **Task status: DONE (source consistency and CI verification).** This is not end-to-end identity-provider verification. Automated KYC remains unavailable; no provider is connected and manual exception review remains the only supported process.
- No hosted migration, identity-document access, KYC decision, deployment or customer-data mutation occurred.


## 2026-12-18 — Customer account centre restoration (verification pending)
- **Goal:** restore the customer dashboard navigation and account-centre layout without removing the restored wallet experience or current KYC submission workflow.
- Source comparison against `feature/binx-wallet-experience` found that the release dashboard had lost the persistent account sidebar, account-settings navigation, ExchangeNav/ExchangeFooter shell and active-staff routing to Support/Admin.
- Restored the responsive account sidebar and exchange shell in `src/app/dashboard/page.tsx` and `src/app/dashboard/dashboard.css`; restored active staff routing while retaining the current `KycSubmissionForm`, live wallet balance lookup, and current wallet/funding messaging.
- Commits: `2725de9` (dashboard structure), `8627289` (responsive account-centre styling), `0b16fbb` (remove obsolete duplicate sign-out import; ExchangeNav owns sign-out UI).
- Static source inspection confirms the KYC form remains rendered and account links now route to dashboard, assets, markets, trade, verification, settings and support.
- **Task status: IN PROGRESS — NOT VERIFIED.** No workflow run has yet been returned for current head `0b16fbbcb990d7d58813218056cf21810e3e5015`; typecheck, lint, unit/database tests and production build must pass before completion. Authenticated runtime/mobile navigation remains untested.
- No deployment, hosted database mutation or customer-data access occurred.

### Account-centre navigation follow-up
- Updated the sidebar's account-security link to target the real KYC/security section; added the matching `security` anchor. Removed the dead `#settings` destination rather than advertising a settings page that does not exist. Commit: `3390d1a659e8b1b4c46dd5b54127e70375ca5810`.
- Current source is committed, but verification is blocked: the GitHub Actions workflow is configured for pushes to this branch and pull requests, yet GitHub returned no workflow run for the current commits. The available GitHub connector exposes run/job inspection and rerun actions, but no workflow-dispatch action. Earlier local clone attempts also failed because the execution environment could not resolve `github.com`; no local package runner is available in this session.
- Attempts: checked push runs for current head (none); checked pull-request runs for current head (none); inspected `.github/workflows/ci.yml` and available GitHub Actions operations (manual dispatch is configured in YAML but no dispatch operation is exposed here). Do not claim build/lint/test success for these dashboard commits.
- **Task status: IN PROGRESS — NOT DONE** until CI and authenticated responsive browser QA pass.


## 2026-12-18 — Account-centre CI verification closure
- **Goal:** verify the restored customer dashboard/account-centre changes at the current release branch head.
- Confirmed branch head: `460c4cba4eb065475c2fa9c4a3e67900591cc215`.
- GitHub Actions push run #315 (`50209245317`) completed with conclusion **success**.
- Pull-request run #316 (`50209252468`) completed with conclusion **success**.
- Both runs passed dependency installation, npm audit, TypeScript, unit tests, ESLint, local Supabase startup, migration reset, database tests, production build and cleanup.
- **Task status: DONE for CI/build verification.** This does not certify authenticated browser/device behavior; responsive runtime QA remains outstanding.
- No production deployment, hosted migration, authenticated customer session or customer-data mutation was performed.
- The older note above saying no run had been returned is superseded by these completed runs.



## 2026-12-18 — Daraja uncertain-outcome protection (verification pending)
- **Goal:** prevent a customer deposit from being marked failed when Daraja may have accepted the STK request but the response was lost.
- Source audit found the STK route marked every thrown initiation error as failed. A network timeout/reset after provider acceptance could therefore strand a real M-Pesa payment: the callback handler ignores intents that are no longer `submitted`.
- Updated `src/lib/payments/daraja.ts` to distinguish explicit provider rejection from an unknown outcome. Transport failures, unreadable responses and incomplete responses are classified as unknown; only an explicit non-zero Daraja `ResponseCode` is a definitive rejection.
- Updated `src/app/api/deposits/stk-push/route.ts` so unknown outcomes remain `initiating`, return a no-retry instruction and are not falsely marked failed. Pre-submission/configuration errors and explicit provider rejections retain the failure path.
- Added unit coverage in `tests/finance.test.ts` for unknown versus rejected outcomes.
- Commits: `859a7b9` (adapter), `9f38ab2` (route), `529be1c` (tests). Branch head verified as `529be1c97c6c353c6f788520e91bad9074187280`; all three changes are present.
- CI for this head has not yet appeared in push or pull-request run queries. **Task status: IN PROGRESS — NOT VERIFIED** until typecheck, tests, lint, database tests and production build pass.
- This reduces false-failure risk but does not provide automated recovery for a lost STK response with no CheckoutRequestID. Such intents require support reconciliation; do not tell customers to retry blindly. End-to-end sandbox verification remains blocked by missing hosted Daraja and service-role credentials.
- No deployment, hosted database mutation or payment request was made.


### CI closure — Daraja uncertain-outcome protection
- **Goal:** verify the STK unknown-outcome safeguard before retaining it on the release branch.
- Push run #321 (`50210049635`) and pull-request run #322 (`50210056283`) both completed successfully. Each passed dependency install, audit, typecheck, unit tests, lint, local Supabase startup, migration reset, database tests and production build.
- Latest branch-head run #324 (`50210086004`) also passed all substantive checks through production build; GitHub cleanup steps were still completing at the time of this update.
- **Task status: DONE for code/CI verification.** No real STK request, provider sandbox reconciliation or wallet credit was tested. An unknown response without a stored CheckoutRequestID still needs support reconciliation; no blind retry is safe.
- No deployment, hosted database mutation or customer payment was made.


## 2026-12-18 — Prevent duplicate pending M-Pesa requests (verification pending)
- **Goal:** enforce the payment safety rule in the customer interface so a pending STK request cannot be accidentally duplicated.
- Source review found the form left the submit button active after creating an intent, and editing fields or switching payment methods cleared the pending result. The server can receive a new idempotency key for each tap, so the copy alone did not prevent duplicate requests.
- Updated `src/components/deposit-form.tsx` to lock amount, phone, payment-method switching and new submission while a deposit intent is non-terminal; retain the pending intent when the STK route returns an error together with its intent ID; and add an explicit status-check action using the existing owner-scoped `GET /api/deposits/[id]` route. Only `reconciled`, `failed` or `expired` statuses unlock a new request. Status lookup errors leave the request locked.
- Commit: `00229ea2807454029a78f5c704b63c194e413eb5`.
- **Task status: IN PROGRESS — NOT VERIFIED.** TypeScript, lint, tests, database tests and production build must pass. The status endpoint depends on the missing hosted Supabase service-role key, so real status lookup and STK E2E remain blocked until that credential is configured.
- No deployment, hosted database mutation or payment request was made.


### CI runner contention mitigation — 18 December 2026
- **Goal:** prevent redundant push and pull-request CI runs for the same branch from competing for Supabase Docker resources and delaying release verification.
- Observed four concurrent workflow runs for the same branch head/nearby commits; each passed npm install, audit, TypeScript, unit tests and lint, then remained at `supabase start` with migration reset, DB tests and build pending.
- Updated `.github/workflows/ci.yml` with a branch-scoped concurrency group and `cancel-in-progress: true`, so push and PR events from the same head branch share a single CI slot and stale runs are cancelled.
- Commit: `63940bb9977f004654e5fbf52e94d25b9bd728f1`.
- **Verification pending:** the new workflow run must complete local Supabase startup, migration reset, database tests, production build and cleanup. This configuration change is not itself proof of the deposit UI passing the full suite.
- No deployment, hosted database mutation or payment request was made.


### CI trigger correction — 18 December 2026
- **Goal:** ensure a single authoritative PR verification run for each release-branch update without push/PR events cancelling each other.
- The first branch concurrency change exposed that push and PR events share the same branch concurrency key; the two new runs cancelled one another. That configuration did not achieve the intended verification.
- Corrected `.github/workflows/ci.yml`: direct push verification remains on `main`; release-branch commits are verified by the existing pull request targeting the review branch; manual dispatch remains available. Branch-scoped concurrency cancels stale PR runs when a newer commit arrives.
- Commit: `2f427409bb4712e077f94227a0626fb8c9d87a5a`.
- **Verification pending:** the PR run for the current branch head must pass Supabase startup, migration reset, DB tests, production build and cleanup. No CI success is inferred from the cancelled runs.


### CI closure — duplicate pending M-Pesa protection (18 December 2026)
- **Goal:** verify the customer-side pending-intent lock and status-check changes before proceeding to payment recovery work.
- Current branch-head PR run #335 (`50210882726`) for commit `858989e43665b3b5fbde94e3107437b3fd7426a7` completed with conclusion **success**.
- All steps passed: npm install, npm audit, TypeScript, unit tests, ESLint, Supabase CLI setup, local Supabase startup, migration reset, database tests, production build and cleanup.
- The duplicate-pending-intent UI change from commit `00229ea2807454029a78f5c704b63c194e413eb5` is included in the tested branch history.
- **Task status: DONE for source/CI verification.** Authenticated owner-scoped status lookup, real Daraja sandbox STK, callback reconciliation and wallet credit remain unverified because the hosted service-role and Daraja configuration are missing.
- No deployment, hosted migration, payment request or wallet mutation was performed.

### Release-branch CI trigger state
- Direct push checks run on `main`; the release branch is checked through its pull request and manual dispatch remains available.
- Branch-scoped concurrency cancels stale runs within the PR branch group. Current PR run #335 passed in full.


## 2026-12-18 — Daraja unknown-outcome reconciliation audit (BLOCKED)
- **Goal:** recover a potentially paid STK request whose Daraja response was lost, without guessing which customer intent to credit.
- Reviewed current STK route, callback route, customer deposit-status route, Daraja adapter and `20261214000500_binx_daraja_deposit_workflow.sql`.
- Confirmed the unknown-outcome path intentionally leaves the intent in `initiating`. The STK adapter throws away any incomplete response; no `MerchantRequestID` or `CheckoutRequestID` is persisted in that case. The callback route only finds an intent by the saved `checkout_request_id`, then validates the saved merchant ID. Therefore a callback for an unknown-outcome intent cannot currently be matched safely.
- Three approaches evaluated:
  1. **Callback matching by CheckoutRequestID:** impossible when the identifier was lost and not stored. Matching only by phone, amount or time would be ambiguous and unsafe; rejected.
  2. **Callback matching by MerchantRequestID:** also unavailable because neither identifier was persisted on the unknown path; no safe association key exists.
  3. **Provider transaction-status/support reconciliation:** a separate, privileged reconciliation flow would need a verified M-Pesa receipt/provider transaction lookup, exact amount/phone/shortcode evidence, duplicate-receipt protection and audited manual association. The repository currently has no admin deposit-reconciliation route or such transaction-status integration. Daraja credentials and hosted service-role key are also absent, preventing provider verification.
- **Decision:** do not add automatic matching, do not credit by phone/amount/time, do not retry the STK request, and do not mark these intents failed. Keep the existing pending/no-retry behavior. This task is **BLOCKED**, not done.
- Required before implementation: approved Safaricom Daraja capability/credentials for transaction-status verification, secure Supabase service-role configuration, and a defined audited staff reconciliation procedure. Any manual association must be based on provider-confirmed transaction evidence and enforce one receipt to one deposit.
- No hosted data was queried or mutated, no payment was initiated, and no deployment was made.


## 2026-12-18 — Customer navigation destination fixes (verification pending)
- **Goal:** ensure the primary navigation and account shortcuts land on existing, usable sections rather than dead anchors.
- Source audit found `/discover#word-of-the-day` did not match the actual `word-of-day` section ID; Convert shortcuts targeted `/assets#convert` while the actual workspace section is `#exchange`; and Deposit/Withdraw shortcuts navigated to destinations that did not open the funding modal. The Favorites tile pointed to a non-existent `#favorites` section although favorites are not implemented.
- Corrected the Word of the Day anchor and Convert destinations. Changed the unimplemented Favorite pairs entry to a clearly disabled “SOON” tile instead of a dead link.
- Added URL destination handling in `AssetsWorkspace`: `/assets?funding=deposit`, `/assets?funding=withdraw`, `/assets#deposit` and `/assets#withdraw` now open the matching funding panel; hash and history changes are observed and listeners are cleaned up.
- Commits: `82aa57c7b479a58f870e732473a3eae25d89875a`, `80711f8c76658e0d780ff79f390e76a041d66cf1`, `34fc45f8e3e6651f5dd76d45dc4abd535801208b`.
- **Status: IN PROGRESS — NOT VERIFIED.** CI, build, and browser navigation checks remain required. No deployment or production data mutation was made.


### Navigation audit follow-up — 18 December 2026 (CI verified)
- **Goal:** ensure sidebar destinations and availability labels accurately reflect the customer-facing sections that exist today.
- Corrected the remaining sidebar Convert shortcut from `/assets#convert` to the actual `/assets#exchange` section.
- Removed the “SOON” marker from Learn & Earn and Word of the Day because both sections are implemented on Discover.
- Marked P2P as “SOON” and changed its description to a preview of the planned marketplace; the destination is a preview card, not a live buy/sell marketplace.
- Commit: `7e187421f255cabe539c23f1d472d8a90eb655ee`.
- **Verification pending:** the earlier navigation CI run #340 was still running and targets the prior commit; the new head needs its own complete CI run. Browser interaction testing remains outstanding.

- A wider destination scan also found the account dashboard's converter shortcut still used `/assets#convert`; corrected it to `/assets#exchange` in commit `6a0584576f8bf1fd87b386d554673395c1f96c24`.
- Confirmed the inspected `/trade#orders`, `/dashboard#verification`, `/dashboard#security`, `/discover#support`, `/assets#deposit` and `/assets#withdraw` destinations have matching anchors or URL handlers in source.


### Navigation verification closure — 18 December 2026
- **Goal:** verify the current customer-navigation destination fixes before moving to the next release priority.
- Verified release branch head: `ac566b6d674ca6985422d1c4eddfbad3ae9a57a4`.
- GitHub Actions PR run #344 (`50211730170`) completed with conclusion **success**.
- All workflow steps passed: locked npm install, npm audit, TypeScript, unit tests, ESLint, local Supabase startup, migration reset, database tests, Next.js production build and cleanup.
- This run includes the recent navigation destination corrections in commits `82aa57c`, `80711f8`, `34fc45f`, `7e18742` and `6a05845`.
- **Task status: DONE for source/CI verification.** Manual browser navigation and responsive device QA remain outstanding; no browser test is claimed.
- The latest Vercel Preview deployment is READY but is behind the branch head. Do not use it for authenticated or data-mutating testing because the existing Preview shares the hosted production Supabase project and there is no isolated Supabase test branch.
- No production deployment, hosted migration, customer session or payment request was made.


## 2026-12-18 — Release documentation and environment reconciliation

### Goal
Make the runbooks, environment template and acceptance checklist match the current source code and hosted infrastructure without changing payment behavior or enabling real-money activity.

### Changes committed
- Updated README scope and release status: wallet and KYC foundations are present; P2P and persistent spot execution are not implemented; public Binance data is reference data only.
- Updated Daraja and deposit runbooks for callback-token authentication, merchant/checkout correlation, provider status query, duplicate protection and unknown STK outcomes.
- Added DARAJA_CALLBACK_TOKEN to .env.example.
- Updated owner inputs and deployment instructions for the required service-role key, Daraja sandbox credentials, public callback host and SSO restrictions.
- Replaced stale eight-migration references with the 15 migrations currently recorded in the hosted BinX Supabase project.
- Rebuilt the acceptance checklist to distinguish CI/source verification from hosted payment, auth and production acceptance.

### Infrastructure checks
- Supabase project glzxngqjdszdvlvuqfob reports ACTIVE_HEALTHY; its migration history contains 15 entries.
- Vercel Preview environment check (values never displayed) confirmed SUPABASE_SERVICE_ROLE_KEY, DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, DARAJA_SHORTCODE, DARAJA_PASSKEY and DARAJA_CALLBACK_URL are empty. DARAJA_CALLBACK_TOKEN is not present in the environment inventory.
- The Vercel custom domain binx.bbroot.com is verified, but its deployment mapping must be checked before using it as the callback host. Default Vercel deployment domains are SSO-protected and are not suitable callback URLs.
- No sandbox payment was initiated. No hosted database mutation or production deployment was made.

### Verification
- The preceding code/navigation CI run #344 completed successfully.
- CI run #352 for the documentation/environment update passed npm install, npm audit, TypeScript, unit tests, ESLint and Supabase CLI setup. It remained in the Supabase local-stack startup step during this inspection; migration reset, database tests and production build were not yet verified.
- The running job's log endpoint returned 404 while the job was active, and run metadata had not advanced. The next commit will supersede this stale run under the branch's concurrency policy; the new run must complete all steps before this task is marked fully verified.
- **Task status: PARTIALLY DONE.** Documentation/environment reconciliation is committed; full CI for the final documentation head remains pending. Hosted Daraja E2E remains BLOCKED on owner credentials and a publicly reachable callback.

### Next priority
1. Complete full CI for the latest documentation head.
2. Improve health reporting so a missing server-only Supabase key is not confused with a configured public Supabase URL.
3. Resume Daraja sandbox E2E only after the owner configures the missing server-side values directly in Vercel.


## 2026-12-18 — Hosted migration drift and KYC availability audit

### Goal
Determine whether the hosted database actually matches the release branch before any payment, KYC or trading workflow is represented as operational.

### Confirmed findings
- Hosted Supabase reports 15 migration-history entries; the current release branch contains 15 migration files. Only 13 match by version/name.
- Release-only migrations: 20261217060000_binx_kyc_submission_workflow and 20261217090000_binx_spot_trading_foundation.
- Hosted-only migrations: 20261217175214_fix_daraja_failed_intent_callback_timestamp and 20261217175736_binx_transactional_email_outbox.
- Other branches contain same-name migration source with different versions: feature/binx-binance-reference-ui has 20261217180000_fix_daraja_failed_intent_callback_timestamp.sql; feature/binx-transactional-emails has 20261217000100_binx_transactional_email_outbox.sql and the send-transactional-email Edge Function. Exact SQL equality to hosted applied migrations has not been established.
- Hosted schema inspection confirms kyc_cases lacks full_legal_name, date_of_birth, consented_at and consent_version. Generated hosted types do not expose submit_kyc_case or review_kyc_case. The current KYC route calls submit_kyc_case; KYC submission is therefore blocked in the hosted environment. It attempts cleanup of uploaded files after the missing-RPC failure, but this is not an acceptable customer experience. Do not collect real identity documents until the migration is reconciled and tested.
- Hosted database contains email_delivery_events and claim_email_delivery/finish_email_delivery, but the current release branch does not contain the email worker or matching migration. Do not claim transactional email is integrated in this release.
- Hosted database has no spot order/fill tables. The spot foundation migration remains intentionally unapplied; order entry stays disabled.
- The current release branch's CI validates its own migrations on a fresh local database. That does not prove the hosted database is aligned.

### Safety decision
- Do not apply, rename, replay or delete any hosted migration.
- Do not use a new migration version to duplicate an already-applied logical migration.
- Do not enable KYC submission, email delivery, spot order entry or real-money workflows based on source files alone.
- Reconcile the exact applied SQL and repository migration history in an isolated Supabase branch before any hosted schema changes. The SQL execution connector was denied; table introspection and generated types were used instead.

### Documentation committed
- README now states KYC submission is blocked and removes the unsupported claim that transactional email is integrated.
- Deployment runbook records the exact migration mismatch and hosted schema findings.
- KYC workflow guide explains the missing hosted submission RPC/columns and explicitly blocks real document collection.
- Acceptance checklist distinguishes local CI from hosted schema readiness.

### Verification
- CI run #353 (`50212605092`) passed install, audit, typecheck, unit tests, lint, local Supabase startup, migration reset, database tests and production build for the preceding documentation head.
- CI run #357 (`50213037678`) for the migration-drift documentation head passed install, audit, typecheck, unit tests, lint and Supabase CLI setup. At last inspection, Supabase local-stack startup was still in progress; migration reset, database tests and build were not yet verified on this head.
- Attempts to inspect active job logs returned 404 while the job was running. Only one workflow run was active, so runner contention was not observed. Do not claim #357 passed until its final conclusion is success.
- **Task status: PARTIALLY DONE.** Migration drift is documented and dangerous hosted changes are blocked. Exact SQL reconciliation and a safe isolated hosted test remain outstanding.

### Updated priorities
1. Resolve migration drift in an isolated Supabase test branch; do not mutate hosted production schema until exact migration SQL and rollback plan are verified.
2. Keep customer KYC submission disabled until the missing workflow migration/RPCs are deployed and end-to-end tested. Automated identity provider remains a separate future requirement.
3. Correct the health endpoint so missing server-only Supabase credentials are distinguishable from a configured public URL.
4. Resume Daraja sandbox testing only after the empty service-role/Daraja Preview variables and missing callback token are supplied directly in Vercel, and the callback host is public and current.
5. Keep spot order entry and P2P disabled until their execution, custody, settlement and dispute controls exist.


## 2026-12-18 — Health endpoint readiness accuracy

### Goal
Prevent the public health endpoint from reporting the database as configured when only browser-safe Supabase settings exist and the server-only service-role credential is missing.

### Changes committed
- Added a pure Supabase readiness helper with three states: not-configured, missing-server-credential, configured-not-probed.
- Updated /api/health to check the Supabase URL, anon key and server-only service-role key without returning any secret values.
- Added unit tests for all three readiness states and included them in the npm test script.
- Removed an incorrect README instruction referencing a nonexistent npm run check:env script.

### Verification
- CI run #361 (`50213379889`) completed with conclusion **success**. npm install, npm audit, TypeScript, the expanded unit-test suite, ESLint, Supabase local startup, migration reset, database tests and Next.js production build all passed.
- **Task status: DONE.** The health readiness correction and all CI checks passed on the tested code head.

### Migration test-environment blocker
- The BinX Supabase project has no existing development branches.
- A request to create a temporary branch was rejected because a cost confirmation ID is required. No branch was created and no cost was incurred.
- Supabase branch creation may incur hourly charges. Obtain the organization-specific cost and explicit owner approval before creating an isolated migration-test branch. Do not bypass the confirmation gate.

### Next actions
1. Confirm CI #361 reaches successful Supabase startup, migration reset, database tests and production build; otherwise log the exact failing step.
2. Obtain explicit approval for the Supabase branch cost before creating an isolated migration-test environment.
3. Reconcile migration drift and repair KYC hosted availability only in that isolated environment first.


## 2026-12-18 — Daraja source reliability and test coverage

### Goal
Make provider response handling deterministic and prove the STK adapter's safe outcomes without real payment credentials or live network requests.

### Changes committed
- Normalized Daraja ResponseCode and ResultCode values to strings before decisions, so numeric zero and string "0" are treated consistently.
- Expanded automated Daraja coverage for configuration readiness, callback URL/token mismatch, production-live gate, invalid environment, numeric STK acceptance, numeric STK Query result, explicit provider rejection, ambiguous network timeout and invalid phone input.
- Updated the security baseline to state the actual trust boundary: Daraja callbacks are not signed messages; the shared URL token is the endpoint authenticator; STK Query confirms checkout status but does not independently return callback amount/phone/receipt metadata. Live payment remains disabled until the separate transaction-detail verification approach is reviewed.
- No credentials, callback token or real provider request was added to source or CI.

### Verification
- CI run #364 (`50213836466`) completed with conclusion **success**.
- npm install, npm audit, TypeScript, ESLint, all unit tests, local Supabase startup, migration reset, database tests and Next.js production build passed.
- The finance/Daraja test process reported 11 tests with 0 failures; trading tests reported 7 with 0 failures; Supabase readiness tests reported 3 with 0 failures.
- Supabase database tests reported 13 tests across 2 files, all successful.
- **Task status: DONE for source reliability and automated test coverage.** No real Daraja sandbox payment was attempted.

### External E2E blocker remains
- Vercel Preview service-role and Daraja credential variables are empty; DARAJA_CALLBACK_TOKEN is absent.
- No public callback URL is configured. Default Vercel deployment domains are SSO-protected.
- Therefore STK Push, provider callback, verified ledger credit and customer wallet update have not been proven end-to-end. Keep live money movement disabled.


## 2026-12-18 — Fail-closed KYC availability

### Goal
Stop customers and administrators from using KYC operations that the hosted database cannot currently support.

### Changes committed
- Added BINX_KYC_WORKFLOW_ENABLED, default false when unset and false in .env.example.
- Customer dashboard continues to show available case status but hides the document upload form while the flag is false.
- POST /api/kyc checks the flag after authentication and before reading multipart data or uploading any file.
- Admin KYC page shows a clear paused state instead of the broken review queue.
- Admin KYC GET/PATCH endpoints reject operations while the flag is false.
- Added a pure availability helper and unit test proving the workflow is disabled unless explicitly enabled.
- Updated README, KYC workflow, owner-input, deployment and acceptance documentation.

### Verification
- CI run #378 (`50214450952`) completed with conclusion **success** on commit `855c160b07265b41344e457182f25e02a884d978`.
- npm install, npm audit, TypeScript, unit tests, ESLint, Supabase local startup, migration reset, database tests and Next.js production build all passed.
- **Task status: DONE as a safety guard.** The KYC product workflow itself is not complete or operational; the flag must remain false until migration drift is reconciled and hosted RPCs are verified.
- No hosted migration, document upload, customer KYC decision or Vercel deployment was performed. Browser visual QA remains outstanding because the available Preview is SSO-protected and stale.

### Next priority
Obtain explicit owner approval for any Supabase branch cost, reconcile the hosted and repository migration histories in an isolated branch, then test the KYC submission/review workflow before enabling the feature flag.


## 2026-12-18 — Trading engine readiness and asset/custody audit

### Goal
Establish whether BinX can safely accept, match and settle real crypto orders, and identify the missing prerequisites before enabling order entry.

### Verified source and database findings
- src/lib/trading/matching-engine.ts is a deterministic in-memory price/time matcher. Its own contract says callers must reserve funds and persist fills/book state transactionally.
- There are no order placement, cancellation, order-history or fill-history API routes under src/app/api.
- The spot migration creates markets, risk controls, orders, fills and order events with RLS, but no order-entry, cancellation, matching or settlement RPCs.
- The spot migration is not applied to hosted Supabase; hosted table inventory has no trading_orders or trading_fills.
- The currency seed enables KES, USD, EUR and GBP; CAD/AUD/ZAR/UGX/TZS/NGN are disabled. No BTC, ETH or USDT currency is seeded. open_wallet_account refuses disabled currencies.
- No crypto deposit/withdrawal network, custody provider, external liquidity provider, fee schedule or trading-reservation integration exists in the release branch.
- Public Binance ticker/depth/trade data is display/reference data only and is not BinX executable liquidity.
- The execution-control row and markets default disabled.

### Changes committed
- Updated docs/TRADING-ENGINE.md and docs/SPOT-TRADING-ROLLOUT.md with the asset, custody, API, persistence and settlement prerequisites.
- Updated README to clarify that only fiat wallet currencies are currently enabled and that the matching core is not a persistent trading engine.
- No trading route, fake liquidity, test balance, crypto asset or hosted database change was introduced.

### Safety decision
- Keep BINX_TRADING_ENABLED=false and all order-entry controls disabled.
- Do not connect the pure matcher directly to a client route or perform multi-step non-transactional wallet writes.
- Do not create fake crypto balances or represent public Binance depth as BinX liquidity.
- A real first release requires an explicit choice between internal customer-to-customer matching and external liquidity routing, approved custody/deposit/withdrawal arrangements, crypto asset support, balance reservations that block withdrawals, atomic matching/fill/fee/journal settlement, idempotent APIs, cancellation release, self-trade prevention, price/risk limits and concurrency tests.
- Isolated Supabase branch creation is still blocked pending cost confirmation and owner approval.

### Verification
- This was a source/schema audit and documentation update; no trading code or hosted schema was changed.
- Prior CI run #378 passed the latest code head before these documentation-only changes. No new CI run was needed for source behavior, but the final full release check remains required.
- **Task status: DONE for readiness audit; NOT DONE for trading engine implementation.** No customer order can currently be submitted, persisted, matched or settled.


## 2026-12-18 — Binance-reference trading terminal port

### Goal
Improve the live market terminal without implying that public Binance data is BinX liquidity or enabling unimplemented order execution.

### Changes committed
- Reviewed open draft PR #6 (feature/binx-binance-reference-ui). It fails CI lint with 7 errors and 4 warnings, removes the customer KYC component from the dashboard, and carries a Daraja migration with a version different from hosted history. The PR was not merged.
- Ported only its trading-terminal component and the isolated terminal CSS block into the release branch.
- The terminal now displays public Binance tickers for the 16 supported market catalogue symbols, live public order-book depth and recent trades over WebSocket.
- Verified the existing Content-Security-Policy already permits the Binance WebSocket host.
- Updated the trade page copy to describe live reference prices/depth/trades accurately.
- Order inputs and the submit button remain disabled. The terminal explicitly labels public depth as not BinX liquidity and states that displayed trades are not BinX executions.

### Verification
- CI run #383 (`50215321308`) completed with conclusion **success** on commit `a17587ea28167dbfda5af9404653d1df047d4736`: install, audit, typecheck, tests, lint, Supabase startup, migration reset, database tests and production build all passed.
- **Task status: DONE for the reference-terminal UI improvement.** No live order execution, charting or real BinX liquidity was added. Browser visual QA remains pending because the Preview deployment is SSO-protected and no new deployment was made.
- PR #6 remains unmerged and must not be merged wholesale until its lint failures, KYC regression and migration-version drift are resolved.

### Next priority
Continue with wallet UX review and trading-engine architecture only after preserving the KYC/payment safety gates. A real engine still requires an explicit internal-vs-external execution decision, approved crypto custody/deposit/withdrawal arrangements, atomic reservation/matching/settlement and isolated migration testing.


## 2026-12-18 — Wallet UX and withdrawal fee control

### Goal
Make the existing wallet clearer and give authorized staff a safe way to configure the KES withdrawal fee without bypassing KYC or the reservation ledger.

### Changes committed
- Wallet overview now calculates the headline spendable total from available_minor rather than posted_balance_minor; reserved funds are not presented as spendable.
- Removed the unused Earn placeholder and renamed Exchange to Currency converter/Convert so indicative FX conversion is not mistaken for a real asset swap.
- Removed the unavailable bank-card deposit tab. M-Pesa STK Push remains the only advertised deposit method.
- Added an MFA/AAL2-protected admin KES withdrawal fee panel. Fee reads come from withdrawal_fee_settings; changes use the audited set_withdrawal_fee RPC.
- Enabling the fee schedule requires an explicit owner-approval confirmation in the UI and API. Changing the fee resets that confirmation.
- Customer GET /api/withdrawals returns fee availability; POST reads the fee table directly and the reservation RPC independently revalidates the fee.
- Withdrawal UI displays the current fee, distinguishes unavailable from disabled settings, and disables submission until the fee is verified and enabled. KYC approval checks remain in both UI and API.
- Preserved the existing withdrawal reservation, idempotency, administrator review and verified completion flow.

### Verification
- CI run #406 (`50216971165`) completed with conclusion **success** on commit `07d381f694f8562ab7a990decbbbfba3d081c8b9`: npm install, npm audit, TypeScript, all unit tests, ESLint, local Supabase startup, migration reset, database tests and production build passed.
- The financial workflow database test confirms a 100-minor-unit fee, idempotent withdrawal reservation, 5,100 minor units reserved, available balance reduced without changing posted ledger balance, and verified completion debiting amount plus fee.
- **Task status: DONE for wallet UX and fee configuration.** The fee remains disabled; no amount was chosen or enabled on the owner's behalf.
- Withdrawal approval is not payout. Daraja B2C payout execution is not integrated; a verified payout must be recorded through the existing controlled completion path.
- No production deployment or live withdrawal was performed. Browser visual QA remains outstanding behind the SSO-protected Preview.

### Owner action still required
Choose the KES withdrawal fee and explicitly approve enabling the fee schedule. Keep it disabled until that decision is made.


## Session closeout — 18 December 2026

### Done
- Daraja adapter response normalization and expanded automated safety tests.
- Fail-closed KYC customer/admin workflow gate; customer uploads are blocked before file processing.
- Binance-reference terminal upgraded with live public ticker, depth and trade tape while BinX order submission remains disabled.
- Wallet UX refined: spendable balance headline, M-Pesa-only deposit method, no unused Earn/card placeholders, and clear indicative-converter labeling.
- MFA/AAL2-protected KES withdrawal fee controls added with explicit owner-approval confirmation; customer withdrawal UI fails closed when fee settings are unavailable or disabled.
- PLAN.md updated after each completed task. Latest code CI run #406 passed; the only commit after that run changes PLAN.md.

### Not done
- No live Daraja STK Push/callback/ledger-credit E2E; provider credentials and public callback configuration are missing.
- KYC workflow is not operational; hosted migration history and required schema/RPC alignment are unresolved. BINX_KYC_WORKFLOW_ENABLED must remain false.
- A persistent trading engine is not implemented. Current matching is in-memory only; no order API, database matching/settlement, crypto wallets, custody, or executable BinX liquidity.
- Crypto deposit/withdrawal custody and network integration are absent.
- Daraja B2C payout is not integrated; withdrawal requests still require controlled administrator review and verified payout completion.
- No production deployment or visual browser QA was performed. Preview access is SSO-protected.

### Risks and release gates
- Keep BINX_KYC_WORKFLOW_ENABLED=false, DARAJA_LIVE_ENABLED=false, BINX_TRADING_ENABLED=false and trading_execution_controls disabled.
- Keep the KES withdrawal fee schedule disabled until the owner chooses and approves the fee.
- Hosted Supabase migration history differs from repository source. No hosted migration was applied.
- Vercel Preview service-role/Daraja variables and callback token are absent.
- Draft PR #6 was not merged: lint fails, it removes the KYC dashboard component, and it contains a conflicting Daraja migration. Only its safe terminal component/CSS were ported.

### Next steps
1. Confirm whether the first live trading model is an internal customer-to-customer limit order book or external liquidity routing.
2. Select the crypto custody/deposit/withdrawal provider and supported assets.
3. Approve the cost, if any, of an isolated Supabase branch; reconcile hosted migration history there before any production migration.
4. Configure Supabase service-role and Daraja credentials/callback settings in Vercel; run real sandbox STK Push and callback E2E.
5. Choose and approve the KES withdrawal fee; keep B2C payout manual until a verified provider integration exists.
6. Complete trading reservations, atomic matching and double-entry settlement, then run concurrency, ledger, browser and production release checks.


## 2026-12-18 — Navigation integrity and customer directory

### Goal
Ensure prominent customer and owner navigation links resolve to real destinations without removing existing account, trading or admin functionality.

### Source findings
- Owner dashboard linked its Customer accounts metric to `/admin/customers`, but no route existed.
- Discover linked its converter card to `/assets#convert`, while the actual wallet converter section is `id="exchange"`.
- Dashboard linked its trading activity shortcut to `/trade#orders`, but the trading activity panel had no matching anchor.
- The Discover support anchor `/discover#support`, wallet funding deep links and dashboard verification/security anchors do have matching destinations.

### Changes committed
- Added `/admin/customers`: read-only customer directory protected by active super-admin role and AAL2. Displays profile display name, shortened account reference and registration date; does not expose email addresses, KYC documents or payment credentials. Customer records are read-only and capped at 100 per page.
- Corrected Discover's converter link to `/assets#exchange`.
- Added the `orders` anchor to the trading activity panel so the dashboard shortcut scrolls to the intended section.
- Existing trading order entry remains disabled; this change only repairs navigation.

### Verification
- Source-level route and anchor audit confirmed the three mismatches above and verified the corresponding target components/route declarations.
- Commits: `87178ca` (customer directory), `0a709ab` (converter link), `e172526` (trade activity anchor).
- Full CI, authenticated browser QA and mobile visual QA are **pending** for this change set. Do not mark the task complete until CI is green.
- No production deployment, hosted database mutation or customer-data modification was performed.


### CI and deployment follow-up
- Initial observation of GitHub Actions run #408 (`50221447651`) showed the local Supabase stack startup still in progress; subsequent checks confirmed it completed successfully, including migration reset, database tests and production build. See Final verification below.
- The Vercel status check independently reports `build-rate-limit` and says retry in 24 hours. No deployment was attempted.
- Browser/device visual QA remains outstanding because a safe current Preview is unavailable. No production deployment or hosted data change occurred.


### Final verification — navigation task
- Expanded the static audit across all app pages and shared navigation components. No additional unresolved internal route or anchor targets were found after the three corrections above.
- GitHub Actions run #408 (`50221447651`) completed with conclusion **success** on code commit `e172526621f66a87ab81f2777a187f9be49617af`.
- All workflow steps passed: dependency install, npm audit, TypeScript, unit tests, ESLint, Supabase CLI setup/start, migration reset, database tests, production build and cleanup.
- The documentation-only PLAN commits after the tested code commit do not change application behavior.
- **Task status: DONE for source navigation fixes and full CI verification.** Browser/device visual QA is still outstanding; no safe Preview deployment was made.
- Vercel continues to report a 24-hour build-rate limit. Do not retry deployment until that limit expires and the Preview's Supabase environment is isolated from production.


## 2026-12-19 — Independent demo position rows

- Replaced the one-row-per-symbol aggregation in the customer trading terminal with a deterministic fill replay that preserves each buy fill as its own position, keyed by its trade ID.
- Sell fills reduce the oldest open position for the same symbol (FIFO); remaining entries keep their own entry price and unrealised P&L. Invalid fills and fully closed positions are excluded.
- Added focused regression tests for separate entries, FIFO partial closes, symbol isolation and invalid/closed fills; added the suite to `npm test`.
- This changes only the clearly labelled paper-trading position display. It does not enable real spot execution, alter balances, create liquidity, or change production controls.
- Commit sequence: `2fcb3da` position derivation; `0bb60c1` terminal integration; `9d9755d` tests; `18c7945` test script.
- CI result: pending at time of this update. No local runtime test or deployment is claimed.
