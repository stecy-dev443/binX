"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Market = { symbol: string; name: string; price: string; changePercent: string };
type MarketResponse = { source: string; fetchedAt: string; markets: Market[] };

const featured = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"];
const marks: Record<string, string> = { BTCUSDT: "₿", ETHUSDT: "◆", BNBUSDT: "B", SOLUSDT: "◎" };

function price(value: string) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number >= 1000
    ? number.toLocaleString("en-US", { maximumFractionDigits: 2 })
    : number.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

export function MarketPulse() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [updatedAt, setUpdatedAt] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState<"loading" | "live" | "error">("loading");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/markets", { cache: "no-store" });
        if (!response.ok) throw new Error("Market source unavailable");
        const result = await response.json() as MarketResponse;
        if (!active) return;
        setMarkets(result.markets);
        setUpdatedAt(result.fetchedAt);
        setSource(result.source);
        setStatus("live");
      } catch {
        if (active) setStatus("error");
      }
    };
    void load();
    const interval = window.setInterval(() => void load(), 30_000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  return <div className="bx-home-market-grid" aria-live="polite">
    {featured.map((symbol) => {
      const market = markets.find((item) => item.symbol === symbol);
      const change = Number(market?.changePercent ?? 0);
      const positive = change >= 0;
      return <Link href={"/markets?q=" + symbol} className="bx-home-market-card" key={symbol}>
        <span className="bx-home-coin">{marks[symbol]}</span>
        <span className="bx-home-market-name"><strong>{symbol.replace("USDT", "")} / USDT</strong><small>{market?.name ?? symbol.replace("USDT", "")}</small></span>
        <span className="bx-home-market-price">
          {status === "live" && market ? price(market.price) : status === "error" ? "Unavailable" : "Loading…"}
          <small className={market ? positive ? "positive" : "negative" : ""}>{market ? (positive ? "+" : "") + change.toFixed(2) + "%" : status === "live" ? "No quote" : "Public ticker"}</small>
        </span>
      </Link>;
    })}
    <div className="bx-market-pulse-meta"><span className={status === "live" ? "is-live" : status === "error" ? "is-error" : ""}/>{status === "live" ? "Public feed · " + source : status === "error" ? "Market source unavailable" : "Connecting to public market data"}{updatedAt ? " · Updated " + new Date(updatedAt).toLocaleTimeString() : ""}</div>
  </div>;
}
