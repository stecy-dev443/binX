# Withdrawal workflow

## Implemented request controls

- Customer submits a KES amount, wallet account and M-Pesa destination.
- The server authenticates the Supabase user and confirms the KES wallet belongs to that user.
- The server reads an owner-controlled withdrawal fee schedule. The schedule is disabled by default; no fee is invented.
- The database locks the wallet, calculates posted ledger balance and active reservations, verifies the configured fee, and creates an idempotent reservation.
- A request appears in the MFA-protected administrator queue.
- Rejection changes the request out of active-reservation states, releasing the reserved balance.
- Approval leaves the reservation active.
- Payout completion is a separate database routine that requires a verified provider reference and posts the ledger movement atomically.

## Not yet enabled

- Fee schedule is disabled until the owner approves an amount for each currency.
- Customer withdrawal requests are KES/M-Pesa only.
- Daraja B2C payout initiation and result callback are not yet implemented.
- No approved request is automatically paid.
- No database migration or withdrawal workflow has been integration-tested against a BinX Supabase project.
