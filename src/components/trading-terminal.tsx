"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Activity, Clock3, LockKeyhole } from "lucide-react";
import { TradingChart } from "@/components/trading-chart";

type Market = { symbol: string; name: string; price: string; changePercent: string; observedAt: string };
type MarketResponse = { markets: Market[]; fetchedAt: string; source: string };
const pairs = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"];
const tabs = ["Open orders", "Order history", "Trade history", "Funds"];

export function TradingTerminal() {
  const params = useSearchParams();
  const requested = params.get("symbol")?.toUpperCase() ?? "BTCUSDT";
  const [symbol, setSymbol] = useState(pairs.includes(requested) ? requested : "BTCUSDT");
  const [data, setData] = useState<MarketResponse | null>(null);
  const [tab, setTab] = useState(tabs[0]);
  const [orderNotice, setOrderNotice] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/markets", { cache: "no-store" });
        if (!response.ok) throw new Error("Market data unavailable");
        const result = await response.json() as MarketResponse;
        if (active) setData(result);
      } catch {
        if (active) setData(null);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 5_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const market = data?.markets.find(item => item.symbol === symbol);
  const positive = Number(market?.changePercent ?? 0) >= 0;

  return <div className="terminal-layout">
    <div className="terminal-main">
      <div className="terminal-pairbar">
        <div className="terminal-pair">
          <span className="market-coin">{symbol === "BTCUSDT" ? "₿" : symbol === "ETHUSDT" ? "◆" : symbol === "BNBUSDT" ? "B" : "◎"}</span>
          <div><strong>{symbol.replace("USDT", "")} / USDT</strong><small>Spot market · Public ticker reference</small></div>
        </div>
        <div className="terminal-stat"><small>Last price</small><strong>{market ? "$" + Number(market.price).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"}</strong></div>
        <div className="terminal-stat"><small>24h change</small><strong className={positive ? "market-up" : "market-down"}>{market ? (positive ? "+" : "") + Number(market.changePercent).toFixed(2) + "%" : "—"}</strong></div>
        <div className="terminal-stat terminal-hide"><small>Market feed</small><strong>{data ? "Connected" : "Unavailable"}</strong></div>
      </div>
      <div className="terminal-pair-select" aria-label="Select market">{pairs.map(pair => <button type="button" key={pair} className={pair === symbol ? "active" : ""} aria-pressed={pair === symbol} onClick={() => setSymbol(pair)}>{pair.replace("USDT", "")}/USDT</button>)}</div>
      <div className="terminal-chart-panel">
        <div className="terminal-panel-head"><strong>Market chart</strong><span className="source-label"><i/>Native BinX chart · Binance public data</span></div>
        <TradingChart symbol={symbol}/>
      </div>
      <div className="terminal-orders-panel">
        <div className="terminal-panel-head"><div className="terminal-tabs" role="tablist" aria-label="Account activity">{tabs.map(value => <button type="button" role="tab" aria-selected={tab === value} key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{value}</button>)}</div></div>
        <div className="orders-empty"><Clock3 size={19}/><strong>{tab === "Funds" ? "Wallet balances are available in Assets" : "No " + tab.toLowerCase() + " to display"}</strong><span>{tab === "Funds" ? "Open your wallet workspace to review account balances." : "This preview does not create or simulate trading activity."}</span></div>
      </div>
    </div>
    <aside className="terminal-side">
      <div className="terminal-side-head"><strong>Order book</strong><span className="pill-disabled">Not connected</span></div>
      <div className="orderbook-columns"><span>Price (USDT)</span><span>Amount</span><span>Total</span></div>
      <div className="orderbook-unavailable"><Activity size={21}/><strong>Liquidity feed not connected</strong><span>BinX does not yet have a verified matching-engine or liquidity feed. No synthetic bids or asks are shown.</span></div>
      <div className="spread-line"><span>Market reference</span><strong>{market ? "$" + Number(market.price).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"}</strong></div>
      <div className="order-entry">
        <div className="terminal-side-head"><strong>Place order</strong><span className="pill-disabled">Unavailable</span></div>
        <div className="order-tabs"><button className="buy" type="button" onClick={() => setOrderNotice("Buy orders are not available yet. BinX will enable order placement after the matching engine, liquidity and risk controls are connected.")}>Buy</button><button className="sell" type="button" onClick={() => setOrderNotice("Sell orders are not available yet. BinX will enable order placement after the matching engine, liquidity and risk controls are connected.")}>Sell</button></div>
        {orderNotice && <p className="order-action-notice" role="status">{orderNotice}</p>}
        <div className="order-disabled" aria-label="Trading is not enabled"><LockKeyhole size={14}/> Trading not enabled</div>
        <p>Order placement stays disabled until BinX's matching engine, liquidity, risk controls and operational approvals are ready.</p>
      </div>
    </aside>
  </div>;
}
