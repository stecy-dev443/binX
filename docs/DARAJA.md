# M-Pesa Daraja integration

## Current implementation

The BinX server-side Daraja adapter, authenticated STK Push endpoint and callback route are implemented. The callback is treated as a notification only: BinX correlates it to a previously stored CheckoutRequestID, queries Daraja status, checks the amount and phone against the deposit intent, and only then calls the service-role-only ledger posting function.

An accepted STK Push response is not proof of payment. The wallet must not be credited until provider verification and atomic journal posting succeed. Duplicate callbacks must not credit twice.

## Supabase status

The eight BinX migrations are applied to the connected Supabase project. The deposit workflow routines create_deposit_intent, claim_deposit_intent, attach_stk_push_result, fail_deposit_intent and record_verified_deposit were also verified in the database catalog.

This does not mean a sandbox payment has been tested. No end-to-end Daraja payment has been executed yet.

## Where credentials go

Add the following as encrypted Environment Variables in Vercel → project binx → Settings → Environment Variables. Do not put Daraja secrets in Supabase SQL, GitHub, source code, browser code or chat.

- DARAJA_ENVIRONMENT=sandbox
- DARAJA_LIVE_ENABLED=false
- DARAJA_CONSUMER_KEY
- DARAJA_CONSUMER_SECRET
- DARAJA_SHORTCODE
- DARAJA_PASSKEY
- DARAJA_CALLBACK_URL=https://<your-preview-domain>/api/webhooks/daraja

Set these for Preview first (and Development only if you are running locally). The callback must be a publicly reachable HTTPS URL. Register the same callback URL in the Daraja sandbox app. Do not use localhost as the callback target.

After adding or changing environment variables, trigger a new Preview deployment so the serverless functions receive them. Keep production variables empty until sandbox tests pass and the business has the required provider approval.

## Sandbox acceptance tests

1. Successful STK payment: provider status is verified and one balanced KES journal entry is posted.
2. Customer cancellation: no wallet credit.
3. Provider failure: no wallet credit.
4. Duplicate callback: no duplicate journal entry or credit.
5. Callback with mismatched amount, phone or request identifiers: rejected and not credited.
6. Delayed callback / timeout: intent remains pending until safely reconciled; never ask the customer to retry blindly.
7. Reconciliation after an accepted STK request whose callback is delayed or lost.

## Production gate

Production mode remains disabled. Do not set DARAJA_ENVIRONMENT=production or DARAJA_LIVE_ENABLED=true until owner approval, Safaricom/Daraja production onboarding, callback security review, finance reconciliation, customer support procedures and applicable legal/compliance approvals are complete.
