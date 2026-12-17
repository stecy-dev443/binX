# Deposit workflow

## Implemented flow

1. An authenticated customer enters a KES amount and M-Pesa phone number.
2. The server creates a pending deposit intent with an idempotency key before calling Daraja.
3. A database claim prevents duplicate STK requests from a retried browser submission.
4. The server initiates the Daraja STK Push and saves the MerchantRequestID and CheckoutRequestID.
5. The callback route correlates the callback to the stored CheckoutRequestID.
6. BinX queries Daraja status and checks the provider result against the original amount, phone and request identifiers.
7. A service-role-only database function records the verified payment event and posts the balanced KES journal entry atomically.
8. Duplicate callbacks return the already-posted journal entry and cannot credit twice.

The callback is a notification, not cryptographic proof of payment. Unknown, mismatched, cancelled, failed or unverified callbacks must never credit a wallet.

## Supabase status

All eight BinX migrations are applied to the connected BinX Supabase project. The deposit routines create_deposit_intent, claim_deposit_intent, attach_stk_push_result, fail_deposit_intent and record_verified_deposit are present in the database catalog.

No further migration needs to be pasted into SQL Editor for this set.

## Remaining before a sandbox payment

- Add Daraja sandbox credentials to the BinX Vercel project as encrypted Preview environment variables.
- Set the public HTTPS callback URL and register the same URL in the Daraja sandbox application.
- Redeploy Preview after setting the variables.
- Run successful, cancelled, failed, duplicate-callback, mismatch and delayed-callback reconciliation tests.
- Confirm the resulting journal entry and wallet balance from the database.

## Current limitations

- KES only. Cross-currency deposit conversion is not enabled.
- No sandbox payment has been executed yet.
- No production payment is enabled.
- Card deposits are not connected to an acquiring provider. The customer interface must not collect card details until an approved PCI-compliant provider-hosted flow is implemented.
