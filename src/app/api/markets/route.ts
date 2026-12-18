import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SYMBOLS = [
  "BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT",
  "DOGEUSDT", "ADAUSDT", "TRXUSDT", "AVAXUSDT", "LINKUSDT",
  "DOTUSDT", "LTCUSDT", "BCHUSDT", "XLMUSDT", "ATOMUSDT",
  "ETCUSDT", "NEARUSDT", "APTUSDT", "ARBUSDT", "OPUSDT"
] as const;

const NAMES: Record<string, string> = {
  BTCUSDT: "Bitcoin", ETHUSDT: "Ethereum", BNBUSDT: "BNB",
  SOLUSDT: "Solana", XRPUSDT: "XRP", DOGEUSDT: "Dogecoin",
  ADAUSDT: "Cardano", TRXUSDT: "TRON", AVAXUSDT: "Avalanche",
  LINKUSDT: "Chainlink", DOTUSDT: "Polkadot", LTCUSDT: "Litecoin",
  BCHUSDT: "Bitcoin Cash", XLMUSDT: "Stellar", ATOMUSDT: "Cosmos",
  ETCUSDT: "Ethereum Classic", NEARUSDT: "NEAR Protocol",
  APTUSDT: "Aptos", ARBUSDT: "Arbitrum", OPUSDT: "Optimism"
};

type BinanceTicker = {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  quoteVolume: string;
  closeTime: number;
};

export async function GET() {
  try {
    const providers = [
      { base: "https://api.binance.com", label: "Binance public 24-hour ticker" },
      { base: "https://data-api.binance.vision", label: "Binance public market-data mirror" }
    ];
    let payload: unknown;
    let source = "";
    let lastError = "No public market provider responded.";

    for (const provider of providers) {
      try {
        const url = new URL(provider.base + "/api/v3/ticker/24hr");
        url.searchParams.set("symbols", JSON.stringify(SYMBOLS));
        const response = await fetch(url, {
          cache: "no-store",
          signal: AbortSignal.timeout(6000)
        });
        if (!response.ok) {
          lastError = provider.label + " returned HTTP " + response.status;
          continue;
        }
        payload = await response.json();
        source = provider.label;
        break;
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Unknown market provider error";
      }
    }

    if (!payload || !Array.isArray(payload)) throw new Error(lastError);
    const markets = (payload as BinanceTicker[]).map((row) => {
      const price = Number(row.lastPrice);
      const changePercent = Number(row.priceChangePercent);
      const quoteVolume = Number(row.quoteVolume);
      if (!SYMBOLS.includes(row.symbol as typeof SYMBOLS[number]) ||
          !Number.isFinite(price) || price <= 0 ||
          !Number.isFinite(changePercent) || !Number.isFinite(quoteVolume) ||
          !Number.isFinite(row.closeTime)) {
        throw new Error("Market provider returned an invalid ticker.");
      }
      return {
        symbol: row.symbol,
        name: NAMES[row.symbol] ?? row.symbol.replace("USDT", ""),
        quote: "USDT",
        price: row.lastPrice,
        changePercent: row.priceChangePercent,
        quoteVolume: row.quoteVolume,
        observedAt: new Date(row.closeTime).toISOString()
      };
    }).sort((a,b) => Number(b.quoteVolume) - Number(a.quoteVolume));

    return NextResponse.json({
      source,
      fetchedAt: new Date().toISOString(),
      markets
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("BinX public market feed unavailable:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(
      { error: "The public crypto market feed is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
