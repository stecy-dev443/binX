# BinX market-data provenance

## Crypto market watch

The homepage reads Binance's public 24-hour ticker endpoint for BTCUSDT, ETHUSDT, BNBUSDT and SOLUSDT through the server route `/api/markets`.

- Source is identified in the UI.
- Provider close time and server fetch time are retained separately.
- The browser refreshes the display every 30 seconds.
- If the provider fails or returns malformed values, the UI shows an unavailable state rather than invented or stale values.
- This feed is informational only. It is not an order book, execution quote, custody proof or trading integration.

## Currency reference converter

The homepage requests one currency pair at a time from ExchangeRate-API Open Access. The provider refreshes its reference data approximately once per day and includes last/next update timestamps.

- The UI labels rates as daily reference data and links to the provider attribution.
- These rates are not live interbank quotes and are not suitable for committing customer funds.
- Fees, spreads, payout costs, quote expiry and provider settlement are not included.
- A contracted provider with an approved commercial agreement and a more suitable update cadence is required before deposit conversion or customer FX transactions can be enabled.

## Failure handling

Both APIs fail closed: provider errors return an unavailable response. The UI does not invent prices or silently substitute an unverified fallback.
