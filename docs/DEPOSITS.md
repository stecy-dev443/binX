# Deposit flow

## Implemented server-side flow

1. Authenticated customer submits a Kenyan phone number, whole KES amount and idempotency key.
2. The server creates a pending KES deposit intent before contacting Daraja.
3. A database claim moves the intent to `initiating`, preventing a retried browser request from sending a second STK prompt.
4. The server sends STK Push using the configured Daraja environment.
5. MerchantRequestID and CheckoutRequestID are attached to the existing intent.
6. The public callback endpoint correlates the callback to that saved CheckoutRequestID.
7. Callback metadata must match the stored merchant request, amount and phone.
8. The server queries Daraja STK status and requires a successful provider result.
9. A service-role-only database function inserts the unique payment event, posts the balanced KES deposit journal entry and marks the intent reconciled atomically.
10. Duplicate callbacks return the already-posted journal entry and cannot credit twice.

## Important trust boundary

The callback is not treated as a cryptographically signed payment proof. It is only a notification. Unknown callbacks are acknowledged without creating a deposit. A callback that cannot be verified against the saved intent and Daraja's status query cannot credit a wallet.

If Daraja accepts an STK request but the application cannot persist its CheckoutRequestID, the customer is instructed not to retry. That intent requires manual reconciliation; a second prompt is not sent automatically.

## Current limitations

- KES only. Cross-currency deposit conversion is not enabled.
- No production Daraja mode until owner approval.
- No database migration has been applied to a BinX Supabase project.
- No live or sandbox payment has yet been executed.
- Provider callback delivery, timeout and reconciliation need end-to-end sandbox testing.
