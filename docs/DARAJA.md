# M-Pesa Daraja integration

## Current implementation

The server-side Daraja adapter, authenticated STK Push endpoint, callback handler, STK status query and ledger-posting database routine are implemented.

The deposit workflow authenticates the customer, creates an idempotent intent, claims it before sending STK Push, stores provider request identifiers, authenticates and correlates the callback, queries Daraja status, checks callback amount/phone/receipt, and calls a service-role-only database routine to record the payment event and post the balanced KES journal entry atomically.

A reconciled intent is acknowledged on duplicate callbacks without another credit. Unknown callbacks cannot create or credit an intent. The callback token is compared in constant time.

## Required server-side environment

Configure these in Vercel encrypted Environment Variables for the intended test environment:

- \`SUPABASE_SERVICE_ROLE_KEY\` — server-only database access required by deposit intent and posting RPCs.
- \`DARAJA_ENVIRONMENT=sandbox\`
- \`DARAJA_LIVE_ENABLED=false\`
- \`DARAJA_CONSUMER_KEY\`
- \`DARAJA_CONSUMER_SECRET\`
- \`DARAJA_SHORTCODE\`
- \`DARAJA_PASSKEY\`
- \`DARAJA_CALLBACK_TOKEN\` — high-entropy random shared secret.
- \`DARAJA_CALLBACK_URL\` — exact public HTTPS callback URL, including the same token as a query parameter, for example \`https://<public-host>/api/webhooks/daraja?token=<same-secret>\`.

Generate the callback token locally (for example, with Node's \`crypto.randomBytes(32)\`), then enter it directly into Vercel and the callback URL field. Do not send the token in chat or commit it. Keep request-query logging disabled or redacted so the callback token is not written to logs.

The callback host must be reachable by Safaricom without an interactive login. Vercel's default deployment domains are SSO-protected in this project; do not register a protected \`vercel.app\` URL as the Daraja callback. Use an owner-approved public HTTPS domain only after verifying that it serves the current callback implementation. Redeploy after changing environment variables and register the exact same callback URL in the Daraja sandbox application.

## Unknown STK outcomes

A timeout or connection reset after the STK request is sent does not prove Daraja rejected it. BinX keeps that intent in \`initiating\`, displays a no-retry instruction and does not mark it failed.

If the provider accepted a request but the response containing CheckoutRequestID was lost, the callback cannot currently be associated with that intent automatically. Do not match by phone, amount or approximate time, and do not send a second STK prompt. Recovery requires provider-confirmed transaction evidence and an audited support reconciliation process that binds one verified receipt to one intent.

## Sandbox acceptance tests

Run only after the service-role key, Daraja sandbox credentials, callback token and public callback URL are configured:

1. Successful STK payment: provider status verified and exactly one balanced KES journal entry posted.
2. Customer cancellation and provider failure: no wallet credit.
3. Duplicate callback: no duplicate payment event or journal entry.
4. Missing/invalid callback token: rejected before database access.
5. Unknown checkout ID or mismatched merchant ID: never credited.
6. Mismatched amount, phone or missing receipt: held for reconciliation and not credited.
7. STK timeout/unknown outcome: intent remains pending and the customer is not asked to retry blindly.
8. Delayed callback and provider status reconciliation.
9. Verify the resulting payment event, journal entry and wallet balance against provider evidence.

## Current status

The code path and database routines are present, and local CI verifies the application and migrations. No successful Daraja sandbox payment has been executed end-to-end. Hosted service-role/Daraja configuration and a publicly reachable callback route remain prerequisites. The code being present is not evidence that M-Pesa push is currently operational.

## Production gate

Keep \`DARAJA_ENVIRONMENT=sandbox\` and \`DARAJA_LIVE_ENABLED=false\`. Do not enable production mode until Safaricom production onboarding, callback security review, legal/compliance approval, settlement reconciliation, customer support procedures and operational controls are independently verified.
