# BinX security baseline

- Never expose service-role, Daraja consumer secret, passkey or signing secrets to the browser.
- All privileged operations must run server-side and enforce role checks from trusted authorization claims.
- Enable RLS on every exposed table. Policies must scope rows to the authenticated principal and explicit role.
- Do not authorize using user-editable profile metadata.
- Do not permit clients to write wallet balances or posted ledger rows.
- Use idempotency keys and provider-side transaction identifiers for payment callbacks.
- Verify callbacks against provider credentials, expected shortcode, amount, currency, account reference and provider transaction status.
- Use integer minor units and explicit currency codes; reject currency mismatches.
- Use immutable posted journal entries. Corrections use compensating entries.
- Require step-up authentication / MFA for privileged actions and withdrawal approvals.
- Apply rate limits, request validation, CSRF-safe session handling, secure cookies, audit events and alerting.
- Do not enable public financial activity until legal, custody, liquidity, reconciliation and incident-response controls are approved.

This document is a baseline, not a completed penetration test or security certification.
