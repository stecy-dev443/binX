import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Only actively listed, high-liquidity USDT spot pairs are exposed in the first
// customer market catalogue. The feed is read-only; listing is not execution.
export const MARKET_ASSETS = [
  ["BTCUSDT", "Bitcoin"], ["ETHUSDT", "Ethereum"], ["BNBUSDT", "BNB"],
  ["SOLUSDT", "Solana"], ["XRPUSDT", "XRP"], ["ADAUSDT", "Cardano"],
  ["DOGEUSDT", "Dogecoin"], ["TRXUSDT", "TRON"], ["LINKUSDT", "Chainlink"],
  ["AVAXUSDT", "Avalanche"], ["DOTUSDT", "Polkadot"], ["LTCUSDT", "Litecoin"],
  ["BCHUSDT", "Bitcoin Cash"], ["TONUSDT", "Toncoin"], ["SUIUSDT", "Sui"],
  ["NEARUSDT", "NEAR Protocol"]
] as const;

export const MARKET_SYMBOLS = MARKET_ASSETS.map(([symbol]) => symbol);
const NAMES = Object.fromEntries(MARKET_ASSETS) as Record<string, string>;
type Ticker = { symbol: string; lastPrice: string; askPrice: string; priceChangePercent: string; closeTime: number };

export async function GET() {
  try {
    let payload: unknown = null;
    for (const host of ["https://data-api.binance.vision", "https://api.binance.com"]) {
      try {
        const url = new URL(host + "/api/v3/ticker/24hr");
        url.searchParams.set("symbols", JSON.stringify(MARKET_SYMBOLS));
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6500) });
        if (!response.ok) continue;
        const candidate: unknown = await response.json();
        if (Array.isArray(candidate) && candidate.length === MARKET_SYMBOLS.length) { payload = candidate; break; }
      } catch { /* use the next read-only public market endpoint */ }
    }
    if (!Array.isArray(payload)) throw new Error("Market feed unavailable");
    const markets = (payload as Ticker[]).map(row => {
      const price = Number(row.lastPrice), ask = Number(row.askPrice), change = Number(row.priceChangePercent);
      if (!MARKET_SYMBOLS.includes(row.symbol as typeof MARKET_SYMBOLS[number]) ||
          !Number.isFinite(price) || price <= 0 || !Number.isFinite(ask) || ask <= 0 || !Number.isFinite(change) || !Number.isFinite(row.closeTime)) {
        throw new Error("Invalid market ticker");
      }
      return { symbol: row.symbol, name: NAMES[row.symbol], quote: "USDT",
        price: row.lastPrice, askPrice: row.askPrice, changePercent: row.priceChangePercent,
        observedAt: new Date(row.closeTime).toISOString() };
    });
    return NextResponse.json({ fetchedAt: new Date().toISOString(), markets },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Market prices are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}