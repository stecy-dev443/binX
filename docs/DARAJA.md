# M-Pesa Daraja integration boundary

## Implemented adapter

`src/lib/payments/daraja.ts` contains server-only functions for:

- OAuth client-credentials token acquisition with short-lived in-process caching.
- East Africa Time timestamp generation.
- STK password construction.
- STK Push initiation.
- STK Push Query by CheckoutRequestID.
- Sandbox/production base URL selection, input validation, timeouts and safe failure messages.

The adapter does not expose credentials to the browser. It is not yet wired to a deposit endpoint or callback persistence because the BinX Supabase project and service credentials have not been provided.

## Required environment

- `DARAJA_ENVIRONMENT=sandbox`
- `DARAJA_LIVE_ENABLED=false` — production mode is blocked unless the owner explicitly changes this after all provider and legal approvals.
- `DARAJA_CONSUMER_KEY`
- `DARAJA_CONSUMER_SECRET`
- `DARAJA_SHORTCODE`
- `DARAJA_PASSKEY`
- `DARAJA_CALLBACK_URL` — public HTTPS callback URL owned by BinX.

For local testing, use a temporary HTTPS tunnel and set the exact callback URL in both the environment and Daraja app configuration. Never accept a callback URL supplied by a browser request.

## Callback trust model

Daraja's STK callback is asynchronous and should be correlated to the CheckoutRequestID saved when BinX initiated the request. Do not treat the callback body as a cryptographically signed payment proof. The final callback handler must:

1. Find the pre-existing pending deposit intent by the stored CheckoutRequestID.
2. Reject unknown, expired, mismatched or already-processed requests.
3. Query Daraja's STK status endpoint using the stored CheckoutRequestID.
4. Verify the provider result, amount, shortcode, currency, account reference and phone against the original intent.
5. Insert the provider event using a unique provider/event key.
6. Post the balanced journal entry exactly once inside a database transaction.
7. Return an acknowledgement only after durable persistence.

An accepted STK Push response means only that Daraja accepted the request. It is not proof that the customer paid. Failed, cancelled, timed-out and duplicate callbacks must never credit a wallet.

## Remaining work

- Persist deposit intents before calling STK Push.
- Store MerchantRequestID and CheckoutRequestID.
- Implement callback route and idempotent event storage.
- Add transactional verified-deposit posting.
- Run sandbox tests for success, cancellation, failure, duplicate callbacks and query reconciliation.
- Obtain production onboarding and approval before changing the environment to production.
