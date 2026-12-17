import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const allowedSymbols = new Set(["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"]);
const allowedIntervals = new Set(["1m", "5m", "15m", "1h", "4h", "1d"]);

type BinanceKline = [number, string, string, string, string, string, ...unknown[]];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const symbol = (params.get("symbol") ?? "BTCUSDT").toUpperCase();
  const interval = params.get("interval") ?? "1h";
  const requestedLimit = Number(params.get("limit") ?? "100");
  const limit = Number.isInteger(requestedLimit) ? Math.max(20, Math.min(200, requestedLimit)) : 100;

  if (!allowedSymbols.has(symbol) || !allowedIntervals.has(interval)) {
    return NextResponse.json({ error: "Unsupported market or chart interval." }, { status: 400 });
  }

  try {
    let raw: unknown = null;
    let provider = "";
    const hosts = ["https://data-api.binance.vision", "https://api.binance.com"];
    for (const host of hosts) {
      try {
        const url = new URL(host + "/api/v3/klines");
        url.searchParams.set("symbol", symbol);
        url.searchParams.set("interval", interval);
        url.searchParams.set("limit", String(limit));
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6500) });
        if (!response.ok) continue;
        const candidate: unknown = await response.json();
        if (Array.isArray(candidate) && candidate.length >= 2) { raw = candidate; provider = host.includes("data-api") ? "Binance public market data" : "Binance public market data"; break; }
      } catch { /* try the next public read-only data host */ }
    }
    if (!Array.isArray(raw)) throw new Error("All public candle feeds are unavailable.");

    const candles = (raw as BinanceKline[]).map((row) => {
      const [time, open, high, low, close, volume] = row;
      const values = [Number(open), Number(high), Number(low), Number(close), Number(volume)];
      if (!Number.isFinite(time) || values.some(value => !Number.isFinite(value)) ||
          values[0] <= 0 || values[1] < Math.max(values[0], values[3]) ||
          values[2] > Math.min(values[0], values[3]) || values[4] < 0) {
        throw new Error("Market candle data failed validation.");
      }
      return { time, open: values[0], high: values[1], low: values[2], close: values[3], volume: values[4] };
    });

    return NextResponse.json({
      symbol,
      interval,
      source: provider,
      fetchedAt: new Date().toISOString(),
      candles
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "The public candle feed is temporarily unavailable." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
