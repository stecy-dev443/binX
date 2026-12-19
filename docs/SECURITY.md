# BinX security baseline

- Never expose service-role, Daraja consumer secret, passkey or callback secrets to the browser.
- All privileged operations must run server-side and enforce role checks from trusted authorization claims.
- Enable RLS on every exposed table. Policies must scope rows to the authenticated principal and explicit role.
- Do not authorize using user-editable profile metadata.
- Do not permit clients to write wallet balances or posted ledger rows.
- Use idempotency keys and provider-side transaction identifiers for payment callbacks.
- Daraja callbacks are not treated as signed messages. The endpoint requires a high-entropy shared callback token in the URL query and compares it in constant time. Redact query strings from logs and never expose the token.
- Correlate callbacks to both stored MerchantRequestID and CheckoutRequestID, then query Daraja for the STK transaction result before any credit.
- Compare callback amount, phone and receipt to the stored intent; the STK Query response does not independently return those metadata fields. The current integration does not call a separate provider transaction-status API to independently verify amount, phone and receipt. Do not enable live payments until this trust boundary is reviewed and the provider-side transaction detail verification path is approved.
- The configured shortcode is used in the server-side STK request and status query. The callback does not independently prove the shortcode or AccountReference. Do not claim that callback metadata alone verifies them.
- Require a non-empty receipt and prevent the same provider receipt from being assigned to multiple deposit intents.
- Unknown STK outcomes remain pending; do not falsely fail them or invite a blind retry. Reconcile only against provider-confirmed evidence.
- Use integer minor units and explicit currency codes; reject currency mismatches.
- Use immutable posted journal entries. Corrections use compensating entries.
- Require step-up authentication / MFA for privileged actions and withdrawal approvals.
- Apply rate limits, request validation, CSRF-safe session handling, secure cookies, audit events and alerting.
- Keep KYC submission unavailable while the hosted database is missing its submission migration/RPCs. Do not collect real identity documents until the schema is reconciled and tested.
- Keep spot order entry and P2P disabled until execution, custody, settlement and dispute controls exist.
- Do not enable public financial activity until legal, custody, liquidity, reconciliation and incident-response controls are approved.

This document is a baseline, not a completed penetration test or security certification.
