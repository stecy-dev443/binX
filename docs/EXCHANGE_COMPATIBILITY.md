# BinX exchange compatibility and release gates

This document distinguishes exchange-style presentation and external market references from actual BinX trading infrastructure. A matching interface does not make BinX a Binance-equivalent exchange.

## Implemented in the exchange preview

- Exchange-first, responsive terminal layout with desktop navigation and mobile menu.
- TradingView chart embed for the selected Binance spot symbol, with interval controls.
- Public 24-hour ticker for 20 selected USDT spot pairs, including price, 24-hour percentage change, quote volume and observation timestamps.
- Binance public market-data mirror fallback when the primary public API is unavailable.
- Selected-symbol Binance public partial-depth WebSocket stream and recent-trade stream.
- Searchable market list, favorites filter and selected-market navigation.
- Existing BinX Supabase authentication, ledger-backed multi-currency wallet foundation, M-Pesa deposit workflow and admin-reviewed withdrawal-request foundation remain separate from the exchange market-data UI.

## Important source boundary

The order book and recent trades shown in this preview are **Binance's public market data**, not BinX orders, BinX liquidity or BinX executions. The preview labels the source explicitly. Trading controls remain disabled. Public market prices are not executable BinX quotes.

## Not implemented

- BinX's own matching engine or price-time-priority order book.
- Customer limit, market, stop-limit or other executable order lifecycle.
- Atomic asset reservation, matching, fills, cancellation, fees and settlement for spot orders.
- BinX trade history, open orders and order-status streaming.
- Crypto deposit address generation, blockchain confirmation monitoring, custody, hot/cold wallet controls or crypto withdrawals.
- Customer KYC/AML, sanctions screening, transaction monitoring, market surveillance and production risk controls.
- Production-ready customer support, disputes, statements and operational reconciliation for a live exchange.

## Infrastructure blockers

- `SUPABASE_SERVICE_ROLE_KEY` has been created in Vercel but was last verified empty in Production, Preview and Development. Server-side wallet and transaction routes cannot be validated end-to-end until the user enters the key directly in Vercel.
- Daraja sandbox credentials are not configured, so M-Pesa STK push and payout-provider flows cannot be exercised end-to-end in the deployed environment.
- No crypto custody or blockchain infrastructure has been selected or provisioned. No customer crypto deposits or withdrawals should be accepted.

## Release rule

Keep the exchange on a protected Preview deployment. Do not enable order submission, credit customer balances, accept crypto deposits, or promote to Production until the matching/settlement implementation, custody, security review, operational controls, jurisdictional/legal requirements and end-to-end tests have passed. Never seed or display invented customer balances, fills, liquidity or performance.

## Current validation

- Vercel Preview build for the exchange branch completed successfully.
- Preview homepage returns HTTP 200 and includes the exchange terminal, chart, order-book and recent-trades regions.
- Preview `/api/markets` returned HTTP 200 with 20 Binance public ticker records and quote-volume fields during the latest smoke test.
- GitHub CI passed typecheck, finance tests, lint, local Supabase migration reset, database tests and Next.js build on commit `057bb81a4e5d8ca8a3d6235d9cfa6824d94fca3f`. Later route and presentation commits were separately built by Vercel Preview; CI must be rerun against the final PR head before merge.

## Derivatives preview update
- Added a dedicated USDⓈ-M Futures workspace at `/futures` with contract selection, public mark/index price, funding rate and countdown, perpetual chart, order book, recent trades, margin-mode/leverage controls for local preview, and positions/order-history tabs.
- Futures public market data is sourced from Binance Futures public WebSocket streams. It is external reference data only; no BinX margin account, funding settlement, risk engine, liquidation engine, positions or order execution exists.
- USDⓈ-M Futures navigation now opens the dedicated preview workspace. COIN-M and Options remain unavailable products and must not be represented as active.
- Corrected Spot depth stream parsing to consume Binance's documented `b` (bids) and `a` (asks) payload fields; the earlier parser expected non-existent `bids` and `asks` fields.
- Both workspaces keep order submission disabled. Public Binance order-book/trade data is never described as BinX liquidity or customer activity.
- Expanded market discovery with All, Favorites, Hot (top quote-volume view), Gainers, Losers and 24h Volume filters; favorite pairs persist in the browser. No unsupported market-cap or listing metrics are fabricated.
