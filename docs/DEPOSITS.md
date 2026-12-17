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


## Additional payment methods and merchant presentation

- The customer deposit screen now presents M-Pesa, Airtel Money and card as distinct payment choices.
- M-Pesa is wired to the existing authenticated Daraja STK Push route. The customer reviews the KES amount and phone number, then explicitly requests the phone prompt. The customer approves on the handset. BinX checks the provider status and only reports success when the ledger workflow reaches `reconciled`.
- The STK request uses the transaction description `BinX Deposit` and a BinX deposit reference. The merchant/payee name displayed by the handset is controlled by the registered Daraja shortcode/business profile at Safaricom; application code cannot override that registered merchant identity. The shortcode must be registered to the intended BinX legal/business name before production.
- Airtel Money is displayed but is not live. It requires an approved Airtel Money merchant/collection account, the applicable Airtel Africa API product and credentials, a callback/verification implementation, and an audited ledger posting path. Do not display it as available until those are supplied and sandbox tests pass.
- Card UI is prepared as a secure provider-hosted checkout / contactless-ready experience, but no card acquiring integration exists yet. Online card acceptance requires an acquiring/payment provider account and hosted checkout or tokenized SDK. The physical “tap card on a mall terminal” flow additionally requires a certified POS terminal and merchant acquiring agreement; a normal website cannot turn a phone/browser into a certified card-present POS terminal. BinX must never collect raw PAN/CVV in its own form.
- No live card or Airtel transaction can be successfully processed until those external provider accounts, credentials, callback URLs and compliance approvals are completed. UI selection is not evidence of payment availability.
