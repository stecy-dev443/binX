# Deposit workflow

## Implemented KES M-Pesa flow

1. An authenticated customer enters a Kenyan mobile number and whole-KES amount.
2. The server creates a pending deposit intent with an idempotency key before calling Daraja.
3. A database claim prevents a retried browser request from sending a second STK prompt.
4. The server initiates STK Push and stores the MerchantRequestID and CheckoutRequestID returned by Daraja.
5. The customer interface locks new submissions while the intent is pending and offers an explicit status check.
6. The callback endpoint requires the configured shared callback token and correlates both provider request identifiers to the saved intent.
7. BinX queries Daraja status and checks callback amount, phone and receipt against the original intent.
8. A service-role-only database function records the unique payment event, posts the balanced KES journal entry and marks the intent reconciled atomically.
9. Duplicate callbacks cannot create a second wallet credit.

The callback is a notification, not cryptographic proof of payment. Unknown, mismatched, cancelled, failed or unverified callbacks must never credit a wallet.

## Unknown outcome and customer protection

If the STK request times out or the connection resets after it is sent, Daraja may have accepted the request even though BinX did not receive the CheckoutRequestID. The intent remains initiating; the form locks a new deposit and instructs the customer not to retry blindly.

Because no CheckoutRequestID is available in that case, the current callback cannot automatically associate the payment. Support must reconcile only against provider-confirmed transaction evidence. Never match a payment by phone, amount or approximate time alone.

## Hosted database status

The dedicated BinX Supabase project is healthy and its migration history currently records 15 migrations. The deposit RPCs are part of the deployed database foundation. This does not prove that a payment provider request or wallet credit has succeeded.

## Required before sandbox payment testing

- A working server-only SUPABASE_SERVICE_ROLE_KEY in Vercel.
- Daraja sandbox consumer key/secret, shortcode and passkey.
- A high-entropy DARAJA_CALLBACK_TOKEN.
- A publicly reachable HTTPS callback URL containing the same token, registered exactly in the Daraja sandbox application.
- A fresh deployment after environment variables are saved.
- A test environment that is safe for authenticated wallet operations.

Do not use a SSO-protected default Vercel deployment URL as the Daraja callback. The callback must be reachable by Safaricom without interactive authentication.

## Withdrawal fee control

The administrator page now includes an MFA-protected KES withdrawal fee setting. It reads the withdrawal_fee_settings table and updates the fee through the audited set_withdrawal_fee database function. The fee remains disabled by default; the customer withdrawal panel displays the fee state and disables submission until an authorized administrator enables it. The reserve_mpesa_withdrawal database function independently rechecks that the configured fee is enabled and matches the submitted fee, preventing a client-side bypass.

A withdrawal request reserves funds and waits for administrator review. Approval is not payout. Daraja B2C payout execution is not implemented, so no automatic M-Pesa payout is sent.

## Current limitations

- KES only; cross-currency deposit conversion is not enabled.
- No successful sandbox payment has been executed end-to-end.
- No production payment is enabled.
- Card deposits are not connected to an approved acquiring provider; do not collect card details.
- A lost STK response without a stored CheckoutRequestID requires provider-confirmed support reconciliation; automatic matching is not implemented.
