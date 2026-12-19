import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Read-only public ticker catalogue. Missing/delisted symbols must not blank
// the entire market page: return every valid ticker the provider supplies.
const MARKET_ASSETS = [
  ["BTCUSDT", "Bitcoin"], ["ETHUSDT", "Ethereum"], ["BNBUSDT", "BNB"],
  ["SOLUSDT", "Solana"], ["XRPUSDT", "XRP"], ["ADAUSDT", "Cardano"],
  ["DOGEUSDT", "Dogecoin"], ["TRXUSDT", "TRON"], ["LINKUSDT", "Chainlink"],
  ["AVAXUSDT", "Avalanche"], ["DOTUSDT", "Polkadot"], ["LTCUSDT", "Litecoin"],
  ["BCHUSDT", "Bitcoin Cash"], ["GRAMUSDT", "Gram"], ["SUIUSDT", "Sui"],
  ["NEARUSDT", "NEAR Protocol"]
] as const;

const MARKET_SYMBOLS = MARKET_ASSETS.map(([symbol]) => symbol);
const NAMES = Object.fromEntries(MARKET_ASSETS) as Record<string, string>;
type Ticker = {
  symbol: string;
  lastPrice: string;
  askPrice: string;
  priceChangePercent: string;
  closeTime: number;
  highPrice?: string;
  lowPrice?: string;
  quoteVolume?: string;
};

function normalize(rows: unknown[]) {
  return rows.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const row = value as Ticker;
    const price = Number(row.lastPrice);
    const ask = Number(row.askPrice);
    const change = Number(row.priceChangePercent);
    if (!MARKET_SYMBOLS.includes(row.symbol as typeof MARKET_SYMBOLS[number]) ||
        !Number.isFinite(price) || price <= 0 ||
        !Number.isFinite(ask) || ask <= 0 ||
        !Number.isFinite(change) || !Number.isFinite(row.closeTime)) return [];
    return [{
      symbol: row.symbol,
      name: NAMES[row.symbol],
      quote: "USDT",
      price: row.lastPrice,
      askPrice: row.askPrice,
      changePercent: row.priceChangePercent,
      highPrice: row.highPrice ?? null,
      lowPrice: row.lowPrice ?? null,
      quoteVolume: row.quoteVolume ?? null,
      observedAt: new Date(row.closeTime).toISOString()
    }];
  });
}

export async function GET() {
  for (const host of ["https://data-api.binance.vision", "https://api.binance.com"]) {
    try {
      const url = new URL(host + "/api/v3/ticker/24hr");
      url.searchParams.set("symbols", JSON.stringify(MARKET_SYMBOLS));
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(6500)
      });
      if (!response.ok) continue;
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) continue;
      const markets = normalize(payload);
      if (markets.length === 0) continue;
      return NextResponse.json({
        fetchedAt: new Date().toISOString(),
        source: "Binance public market data",
        partial: markets.length !== MARKET_SYMBOLS.length,
        markets
      }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      // Try the alternate public endpoint before reporting a feed outage.
    }
  }
  return NextResponse.json(
    { error: "Market prices are temporarily unavailable.", markets: [] },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}
