"use client";

import { useEffect, useState } from "react";

type Market = {
  symbol: string;
  name: string;
  quote: string;
  price: string;
  changePercent: string;
  observedAt: string;
};

type MarketResponse = {
  source: string;
  fetchedAt: string;
  markets: Market[];
};

const icons: Record<string, string> = { BTCUSDT: "₿", ETHUSDT: "◆", BNBUSDT: "B", SOLUSDT: "◎" };

export function MarketWatch() {
  const [data, setData] = useState<MarketResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/markets", { cache: "no-store" });
        if (!response.ok) throw new Error("Market feed unavailable");
        const result = await response.json() as MarketResponse;
        if (!active) return;
        setData(result);
        setError("");
      } catch {
        if (active) setError("Live market feed unavailable. No prices are being displayed.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const interval = window.setInterval(() => void load(), 10_000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  return (
    <aside className="market-card" id="markets">
      <div className="market-head"><div><strong>Crypto market watch</strong><br/><small>Public 24-hour ticker · USDT pairs</small></div><span className="pill">{data ? "LIVE FEED" : "CONNECTING"}</span></div>
      {data?.markets.map((market) => {
        const change = Number(market.changePercent);
        const positive = change >= 0;
        return <div className="pair" key={market.symbol}>
          <div className="coin"><span className="coin-icon">{icons[market.symbol] ?? "•"}</span><div><strong>{market.symbol.replace("USDT", "")}</strong><small>{market.name}</small></div></div>
          <div className="price">{Number(market.price).toLocaleString("en-US", { maximumFractionDigits: 8 })} <small style={{color:positive?"var(--green)":"var(--red)"}}>{positive?"+":""}{change.toFixed(2)}%</small></div>
        </div>;
      })}
      {!data && <div style={{padding:"25px 0",fontSize:12,color:"var(--muted)"}}>{loading ? "Connecting to public market data…" : error}</div>}
      <div className="card-foot"><span>{data ? "Updated " + new Date(data.fetchedAt).toLocaleTimeString() : "No cached prices"}</span><span>{data?.source ?? "Provider not connected"}</span></div>
      <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.5,marginBottom:0}}>Market information only. Not an order book, trade execution price or investment recommendation.</p>
    </aside>
  );
}