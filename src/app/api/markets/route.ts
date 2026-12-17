import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SYMBOLS = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"] as const;
const NAMES: Record<string, string> = {
  BTCUSDT: "Bitcoin",
  ETHUSDT: "Ethereum",
  BNBUSDT: "BNB",
  SOLUSDT: "Solana"
};

type BinanceTicker = {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  closeTime: number;
};

export async function GET() {
  try {
    let payload: unknown = null;
    for (const host of ["https://data-api.binance.vision", "https://api.binance.com"]) {
      try {
        const url = new URL(host + "/api/v3/ticker/24hr");
        url.searchParams.set("symbols", JSON.stringify(SYMBOLS));
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6500) });
        if (!response.ok) continue;
        const candidate: unknown = await response.json();
        if (Array.isArray(candidate) && candidate.length === SYMBOLS.length) { payload = candidate; break; }
      } catch { /* try next public ticker host */ }
    }
    if (!Array.isArray(payload)) throw new Error("All public ticker providers are unavailable.");

    const markets = (payload as BinanceTicker[]).map((row) => {
      const price = Number(row.lastPrice);
      const changePercent = Number(row.priceChangePercent);
      if (!SYMBOLS.includes(row.symbol as typeof SYMBOLS[number]) ||
          !Number.isFinite(price) || price <= 0 ||
          !Number.isFinite(changePercent) || !Number.isFinite(row.closeTime)) {
        throw new Error("Market provider returned an invalid ticker.");
      }
      return {
        symbol: row.symbol,
        name: NAMES[row.symbol],
        quote: "USDT",
        price: row.lastPrice,
        changePercent: row.priceChangePercent,
        observedAt: new Date(row.closeTime).toISOString()
      };
    });

    return NextResponse.json({
      source: "Binance public 24-hour ticker",
      fetchedAt: new Date().toISOString(),
      markets
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "The public crypto market feed is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}