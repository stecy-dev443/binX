# BinX Matching Engine Core

This deterministic matching core implements price-time priority using integer price ticks and quantity lots.

- Best-price then FIFO matching.
- Limit and market orders.
- GTC, IOC and FOK time-in-force.
- Partial fills at maker prices.
- Self-trade prevention: cancel the incoming taker.
- Integer fee calculation and strict order validation.

## Not yet a production exchange
This module is intentionally pure and is not wired to customer order submission. It does not authenticate users, reserve base/quote balances, persist order books or fills, serialize concurrent matching, post ledger journals, hedge to an external venue, custody assets, or reconcile venue fills.

Before customer execution is enabled, these controls must be implemented with transactional database locking, idempotency, double-entry settlement, market risk limits, operational monitoring, venue/liquidity integration, and independent tests. Public third-party market prices and depth are references, not BinX liquidity. Never advertise this isolated core as live trading.
 
## Asset, custody and execution prerequisites — 18 December 2026

The current matching core is not a production trading engine:

- The pure TypeScript matcher performs deterministic in-memory price/time matching. Its own contract requires callers to reserve funds and persist fills/book state transactionally.
- There are no order placement, cancellation, order-history or fill-history API routes under src/app/api.
- The spot migration creates market, order, fill, event, risk and execution-control tables only. It creates no order-entry, cancellation, matching or settlement RPCs.
- The spot migration is not applied to the hosted Supabase database; hosted schema inspection found no trading_orders or trading_fills tables.
- The wallet currency seed contains enabled KES, USD, EUR and GBP, with other seeded fiat currencies disabled. It contains no BTC, ETH or USDT. open_wallet_account rejects any currency that is not enabled.
- No crypto deposit/withdrawal network integration, custody provider, external liquidity provider, fee schedule or trading-reservation integration exists in the release branch.
- The public Binance feed is display/reference data only. It is not BinX liquidity and must never be represented as executable depth.

The engine must remain disabled. A real first release requires an explicit execution model (internal customer-to-customer matching or external liquidity routing), approved crypto custody/deposit/withdrawal arrangements, supported assets and fee schedule, available-balance reservations that also block withdrawals, atomic matching and journal settlement, idempotent order APIs, cancellation/release, self-trade prevention, price/risk limits, kill-switch controls, and concurrency/ledger tests.

Do not seed customer crypto balances, create fake liquidity, or enable markets merely to make the terminal look active.
