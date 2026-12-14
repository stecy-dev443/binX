import { NextRequest, NextResponse } from "next/server";

export const revalidate = 3600;

const ALLOWED = new Set(["KES", "USD", "EUR", "GBP", "CAD", "AUD", "ZAR", "UGX", "TZS", "NGN"]);

type ProviderRates = {
  result?: string;
  rates?: Record<string, number>;
  time_last_update_utc?: string;
  time_next_update_utc?: string;
};

export async function GET(request: NextRequest) {
  const base = (request.nextUrl.searchParams.get("base") ?? "KES").toUpperCase();
  const quote = (request.nextUrl.searchParams.get("quote") ?? "USD").toUpperCase();
  if (!ALLOWED.has(base) || !ALLOWED.has(quote)) {
    return NextResponse.json({ error: "Unsupported currency pair." }, { status: 400 });
  }
  if (base === quote) {
    return NextResponse.json({ base, quote, rate: "1", source: "Identity rate", observedAt: null, nextUpdateAt: null, rateType: "identity" });
  }

  try {
    const endpoint = (process.env.EXCHANGE_RATE_PROVIDER_URL ?? "https://open.er-api.com/v6/latest").replace(/\/$/, "");
    const response = await fetch(endpoint + "/" + base, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error("Reference rate provider returned HTTP " + response.status);
    const payload = await response.json() as ProviderRates;
    const rate = payload.rates?.[quote];
    if (payload.result !== "success" || typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
      throw new Error("Reference rate is unavailable for this currency pair.");
    }

    return NextResponse.json({
      base,
      quote,
      rate: String(rate),
      source: "ExchangeRate-API Open Access",
      observedAt: payload.time_last_update_utc ?? null,
      nextUpdateAt: payload.time_next_update_utc ?? null,
      rateType: "daily-reference",
      attribution: "Rates By ExchangeRate-API",
      attributionUrl: "https://www.exchangerate-api.com/"
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json(
      { error: "Reference exchange rates are temporarily unavailable. Try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}