# BinX ledger model

## Core invariant

For each posted journal entry and each currency independently:

**sum(debits) = sum(credits)**

Amounts are stored as integer minor units and currencies are never netted against each other. FX conversion is represented by balanced entries in each currency plus a quote record linking the two legs; a rate alone is not a ledger posting.

## Posting lifecycle

1. Validate actor, account ownership, account status, currency, amount and idempotency key.
2. Lock affected wallet/ledger account rows in a deterministic order.
3. Check available balance from posted journal lines (including active withdrawal reservations).
4. Insert a draft journal entry and its lines.
5. Verify per-currency balance and account/currency compatibility.
6. Mark posted within the same database transaction.
7. Commit and emit an outbox event for notifications/reconciliation.

## Balance calculation

For a customer liability account, customer available balance is credits minus debits, less active reservations not yet posted as a final payout. The production implementation must use one authoritative transactional function for reservation and posting. Do not maintain a separately writable balance cache as the source of truth.

## Important distinction

A successful STK Push initiation is not a successful deposit. A callback is not trusted until authenticity and provider transaction status are verified. A withdrawal approval is not proof of payout. Reconciliation is required before final status.


## Implemented server-side wallet and withdrawal routines

The database migrations now define:

- Wallet opening that creates an empty customer liability account only for an enabled currency.
- A service-role-only balance read function that returns integer minor-unit values as decimal text.
- Withdrawal reservation under a wallet row lock, with idempotency and available-balance checks.
- Admin review restricted to finance_admin/super_admin profiles.
- Rejection releases the reservation by changing the request out of the active-reservation states.
- Verified payout completion posts a balanced customer-liability debit, settlement-asset credit and optional fee-income credit in the same database transaction.

These SQL routines have not yet been applied to or executed against a BinX Supabase project. They must be run and integration-tested on a disposable database before being treated as operational. The settlement asset ledger account is an accounting control, not evidence of actual safeguarded funds.
