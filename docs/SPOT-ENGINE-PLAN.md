# BinX Spot Trading Engine — Engineering Plan

**Working branch:** `feature/binx-polish-review`  
**Status:** Design and implementation audit; spot execution remains disabled.  
**Safety:** This work must not enable production trading, modify customer balances, or apply migrations to the connected Supabase project without a separate reviewed release decision.

## Verified starting point

- `src/lib/trading/matching-engine.ts` contains a deterministic in-memory price/time-priority matcher using integer price ticks and quantity lots.
- Supported order instructions in the pure matcher: limit and market; GTC, IOC and FOK; partial fills; maker-price execution; self-trade prevention.
- `tests/trading-engine.test.ts` contains seven deterministic tests covering price/FIFO, partial IOC, GTC resting, FOK, self-trade prevention, market IOC and fee arithmetic.
- `src/lib/finance/ledger.ts` provides integer/BigInt journal invariants and available-balance arithmetic.
- Existing database foundations include immutable posted journal entries, wallet liability accounts, withdrawal reservations, server-only financial RPCs and audit events.
- `src/components/trading-terminal.tsx` displays public Binance reference prices and public depth. It explicitly labels public depth as reference-only and keeps order entry disabled.
- There is no verified spot order API, persisted BinX order book, trade/fill table, atomic spot settlement routine or customer order history implementation.
- Public Binance liquidity must never be represented as BinX customer liquidity or used as a substitute for internal executable orders.

## Target architecture

1. **Market configuration:** Admin-controlled enabled markets, base/quote currencies, tick size, lot size, min/max notional, status and risk bands. No market is enabled without custody, liquidity and operational approval.
2. **Order API:** Authenticated server route; same-origin/CSRF protections; schema validation; idempotency key; account and market status checks; rate limits; no client-supplied owner ID or balance.
3. **Transactional order service:** Lock the market sequencing row and relevant wallet/ledger rows in a deterministic order. Reserve the maximum required funds before matching. Use integer minor units/ticks/lots only.
4. **Matching:** Price-time priority, maker-price execution, partial fills, IOC/FOK/GTC semantics, deterministic self-trade prevention and bounded market-order protection. Persist book changes and fills in the same database transaction.
5. **Settlement:** For each fill, atomically debit buyer quote liability and credit buyer base liability; debit seller base liability and credit seller quote liability; record fee income in the appropriate currency. Journal entries must balance independently per currency. All entries and fills must be idempotent and immutable after posting.
6. **Order lifecycle:** Persist accepted, partially filled, filled, cancelled, rejected and expired states; original and remaining quantity; reserved amount; executed quantity; average price; timestamps and cancellation reason. Cancellation releases only the unfilled reservation.
7. **Read models:** Customer-owned open orders, order history and trade history; internal BinX order book and recent trades. Public external market data remains separately sourced and labelled.
8. **Operations and risk:** Per-market kill switch, account freeze, max order size/notional, price collars, market-order slippage cap, stale-market guard, rate limits, reconciliation, audit trail and alerting.

## Mandatory correctness rules

- No floating-point arithmetic in financial paths.
- No client-side wallet or ledger writes.
- Never accept an order unless its funds can be reserved atomically.
- Never permit a negative available balance or double reservation.
- A duplicate idempotency key with different parameters must fail.
- A duplicate request with identical parameters must return the original result.
- Every fill must settle exactly once; a failed transaction must leave neither partial book changes nor partial ledger postings.
- Cancellation races must serialize against matching and release only the remaining reserve.
- Market orders must have a maximum notional/slippage guard and cannot rest.
- Self-trades must be prevented according to one explicit policy.
- All admin actions and kill-switch changes must be attributable and audited.
- No external exchange depth is ever inserted into the BinX order book.

## Delivery sequence

### Phase A — Complete the transactional foundation
- Design and review market, order, fill, sequence and reservation schema.
- Add service-role-only database functions with explicit actor verification at the API boundary.
- Add atomic order acceptance, matching, settlement and cancellation.
- Add pgTAP concurrency, idempotency, accounting, reservation and rollback tests.

### Phase B — API and customer history
- Implement authenticated order placement/cancellation endpoints.
- Implement customer open-order, order-history and trade-history endpoints.
- Add authorization tests proving one customer cannot inspect or mutate another customer's orders.

### Phase C — Terminal integration
- Replace disabled Buy/Sell notices with authenticated order forms only after Phase A/B pass.
- Display internal BinX order book and recent trades only when backed by persisted BinX orders/fills.
- Keep external market data clearly labelled as a reference feed.
- Add order confirmation, insufficient-funds, partial-fill and cancellation states.

### Phase D — Release verification
- Run npm ci, npm audit, typecheck, all unit tests, lint and production build.
- Apply migrations only to a disposable database first; run full database tests there.
- Run authenticated desktop/mobile end-to-end tests with test accounts and isolated demo balances.
- Load/concurrency test matching, settlement, cancellation and idempotency.
- Obtain independent security, custody/liquidity, reconciliation and Kenyan legal/regulatory sign-off before any real-money enablement.

## Explicitly out of scope until the engine is accepted

- P2P marketplace and escrow.
- Live-money spot trading.
- Claims of BinX liquidity based on external exchange order books.
- Automatic production migrations or deployments.
- Any use of real customer balances or payment records for tests.

## Current release decision

**Trading remains disabled.** The pure matching algorithm is a useful component, not a production trading engine. No database migration in this plan is applied to the connected Supabase project.