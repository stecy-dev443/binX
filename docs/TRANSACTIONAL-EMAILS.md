# BinX transactional email setup

## Current scope

The first automated receipt is for M-Pesa deposits only. It is sent only after the Daraja callback has been checked against the saved request, the provider status query confirms success, the receipt/amount/phone match, and `record_verified_deposit` has posted the ledger entry and marked the deposit reconciled.

The email function re-checks the reconciled deposit and verified payment event before sending. A database outbox uses a unique event key to prevent duplicate receipts. Email delivery failure never reverses a posted payment or blocks Daraja's callback acknowledgement.

## Supabase

The production project has the `send-transactional-email` Edge Function deployed with JWT verification enabled. The outbox migration creates `email_delivery_events`, enables RLS, denies client roles access, and grants access only to `service_role`.

## Resend setup required

1. Create a Resend account at https://resend.com/.
2. Add and verify the sending domain you control. For BinX, use a sender on `binx.bbroot.com` only after Resend confirms the DNS records are verified. Do not use a Gmail address as the From address.
3. Create an API key with sending permission.
4. In Supabase Dashboard → Project Settings → Edge Functions → Secrets, add:
   - `RESEND_API_KEY` = the Resend API key
   - `RESEND_FROM_EMAIL` = e.g. `BinX <receipts@binx.bbroot.com>` (only after domain verification)
   - `BINX_SUPPORT_EMAIL` = `customersupportbinx@gmail.com`
5. Send a controlled test deposit through the Daraja sandbox using a test customer account and verify delivery, formatting, and the outbox row status.

Never put the Resend API key in GitHub, browser code, or chat.

## Important

- Until the Resend secrets are configured, the Edge Function deliberately refuses to send. No fake or unverified receipt is sent.
- Auth registration, password reset and email confirmation templates are a separate Supabase Auth SMTP / Send Email Hook configuration.
- Withdrawal and exchange emails are not enabled by this first release; they need explicit, authoritative completion events (an approved withdrawal request is not proof that the M-Pesa payout has been paid).
- The sending domain must be verified before using a BinX domain as the From address.
