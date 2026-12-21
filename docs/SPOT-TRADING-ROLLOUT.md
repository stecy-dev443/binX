# BinX spot trading rollout

## Current safety state

The matching core is deterministic and uses integer ticks/lots. This does not by itself make an exchange production-ready.

The database foundation migration `20261217090000_binx_spot_trading_foundation.sql` adds market metadata, execution controls, risk-limit configuration, customer order history, fills and append-only order events. It deliberately does not create an order-entry RPC or ledger settlement routine.

All execution controls default to OFF. No markets are enabled by this migration. No customer balances are reserved or moved. No external liquidity provider is assumed.

## Required rollout gates

1. Select and contract an appropriately licensed liquidity/custody provider for the jurisdictions and assets BinX supports.
2. Establish verified asset custody, deposit crediting, withdrawal signing and reserve reconciliation. A quote feed is not spendable liquidity.
3. Implement a server-only order-entry transaction that authenticates the caller, locks the market/book and relevant wallet accounts, checks idempotency, market state, price bands, notional and open-order limits, reserves funds, and persists the accepted order atomically.
4. Integrate the matching core under serializable/explicit row-lock protection. Persist maker/taker fills and order state in the same transaction. Prevent self-trading and stale-book execution.
5. Implement balanced, immutable double-entry settlement per fill. Reconcile base and quote asset movements and fees; never derive customer balances from order or fill rows.
6. Implement cancel/replace, reservation release, failure recovery, replay/idempotency, provider reconciliation and operational monitoring.
7. Run deterministic unit tests, database concurrency tests, failure-injection tests, security/RLS review and a full sandbox certification before any live flag is enabled.

## Liquidity policy

Internal customer orders are the only eligible internal counterparties. Public market-data depth is informational and must never be treated as BinX executable liquidity. External routing remains disabled until a real provider adapter, contractual permissions, balances, risk controls and reconciliation are in place. Unmatched quantities must remain unfilled or be cancelled according to time-in-force.

## Activation policy

Never enable order entry merely because the UI is ready or a matching function returns fills. The kill switch must remain OFF until every rollout gate is signed off. Production activation requires explicit Super Admin approval and applicable regulatory authorization.

## Additional prerequisites confirmed — 18 December 2026

The release branch has a pure in-memory matching function and a database schema foundation, but no persistent execution path. The hosted database has not received the spot migration and has no order/fill tables. There are no order-entry/cancel/read API routes or SQL RPCs for matching and settlement.

The wallet currency catalog currently enables only KES, USD, EUR and GBP. No BTC, ETH or USDT wallet currencies are seeded/enabled; the wallet-opening RPC refuses disabled currencies. No crypto deposit/withdrawal network, custody integration or external liquidity provider is connected. Public Binance market data is display-only and is not BinX liquidity.

Do not enable order entry until the owner selects the execution model and approved custody/liquidity providers, and engineering implements:
- Crypto asset and wallet accounting backed by real custody/deposit/withdrawal arrangements.
- Atomic order acceptance, reservation, matching, fill creation, fees, journal settlement and cancellation release in one database transaction.
- Withdrawal checks that subtract active trading reservations, preventing reserved funds from being withdrawn.
- Idempotency, price-time priority, self-trade prevention, market/price bands, per-user limits and kill-switch enforcement.
- Concurrency, replay, insufficient-funds, partial-fill, cancellation, fee and balanced-ledger tests.
- An isolated Supabase migration test and hosted reconciliation before any schema deployment.

No customer orders, fake balances or simulated liquidity are permitted in production.


## Parallel paper-trading track — 19 December 2026

An authenticated demo paper-trading path is now available in the terminal for BTC/USDT and ETH/USDT. Each customer receives an isolated virtual account (10,000 test USDT, 0.1 test BTC and 1 test ETH). Demo market orders are recorded in dedicated demo tables and execute only at a current public reference quote. Every fill is explicitly labelled `SIMULATED_PAPER_FILL`. This is a learning/testing simulation, not exchange execution, not a real order book, and never touches production wallet balances.

The live-trading schema foundation has also been applied to the hosted database. It currently contains zero configured live markets, zero live orders and zero live fills. All live execution controls remain OFF. The schema is groundwork only: it does not provide order entry, funds reservation, a production matching transaction, custody or settlement. Continue the live rollout gates above before considering activation.


The demo RPC runs as `SECURITY INVOKER`; its write grants and RLS policies are scoped to the authenticated owner. The live mode status is displayed alongside the demo panel, with the verified live execution state shown as locked.