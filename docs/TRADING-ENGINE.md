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
