"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock3, LockKeyhole } from "lucide-react";
import { TradingChart } from "@/components/trading-chart";

type Market = { symbol: string; name: string; price: string; changePercent: string; observedAt: string };
type MarketResponse = { markets: Market[]; fetchedAt: string };
const pairs = ["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","ADAUSDT","DOGEUSDT","TRXUSDT","LINKUSDT","AVAXUSDT","DOTUSDT","LTCUSDT","BCHUSDT","TONUSDT","SUIUSDT","NEARUSDT"];
type DepthLevel = { price: string; quantity: string; total: number };
const tabs = ["Open orders", "Order history", "Trade history", "Funds"];

export function TradingTerminal() {
  const params = useSearchParams();
  const requested = params.get("symbol")?.toUpperCase() ?? "BTCUSDT";
  const [symbol, setSymbol] = useState(pairs.includes(requested) ? requested : "BTCUSDT");
  const [data, setData] = useState<MarketResponse | null>(null);
  const [tab, setTab] = useState(tabs[0]);
  const [orderNotice, setOrderNotice] = useState("");
  const [bids, setBids] = useState<DepthLevel[]>([]);
  const [asks, setAsks] = useState<DepthLevel[]>([]);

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
    let socket: WebSocket | null = null; let retry: number | undefined; let delay = 1500;
    const connect = () => {
      if (!active) return;
      try {
        socket = new WebSocket("wss://stream.binance.com:9443/stream?streams=" + pairs.map(pair => pair.toLowerCase() + "@ticker").join("/"));
        socket.onmessage = event => {
          try {
            const t = (JSON.parse(String(event.data)) as {data?:{s:string;c:string;P:string;E:number}}).data;
            if (!t || !active) return;
            setData(previous => previous ? {...previous,markets:previous.markets.map(m=>m.symbol===t.s?{...m,price:t.c,changePercent:t.P,observedAt:new Date(t.E).toISOString()}:m),fetchedAt:new Date().toISOString()} : previous);
          } catch {}
        };
        socket.onopen = () => { delay = 1500; };
        socket.onclose = () => { if(active){retry=window.setTimeout(connect,delay);delay=Math.min(delay*1.8,15000);} };
        socket.onerror = () => socket?.close();
      } catch { retry=window.setTimeout(connect,delay); }
    };
    connect();
    return () => { active = false; if(retry)window.clearTimeout(retry); socket?.close(); };
  }, []);

  useEffect(() => {
    let active = true; let socket: WebSocket | null = null; let retry: number | undefined; let delay = 1500;
    const connect = () => {
      if (!active) return;
      try {
        socket = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@depth20@100ms`);
        socket.onmessage = event => {
          try {
            const payload = JSON.parse(String(event.data)) as {bids?:string[][];asks?:string[][]};
            if (!active) return;
            const map=(levels:string[][])=>levels.slice(0,10).map(level=>({price:level[0],quantity:level[1],total:Number(level[0])*Number(level[1])}));
            setBids(map(payload.bids??[])); setAsks(map(payload.asks??[]));
          } catch {}
        };
        socket.onopen=()=>{delay=1500;};
        socket.onclose=()=>{if(active){retry=window.setTimeout(connect,delay);delay=Math.min(delay*1.8,15000);}};
        socket.onerror=()=>socket?.close();
      } catch { retry=window.setTimeout(connect,delay); }
    };
    connect();
    return()=>{active=false;if(retry)window.clearTimeout(retry);socket?.close();};
  },[symbol]);

  const market = data?.markets.find(item => item.symbol === symbol);
  const positive = Number(market?.changePercent ?? 0) >= 0;

  return <div className="terminal-layout">
    <div className="terminal-main">
      <div className="terminal-pairbar">
        <div className="terminal-pair">
          <span className="market-coin">{symbol === "BTCUSDT" ? "₿" : symbol === "ETHUSDT" ? "◆" : symbol === "BNBUSDT" ? "B" : "◎"}</span>
          <div><strong>{symbol.replace("USDT", "")} / USDT</strong><small>BinX spot market</small></div>
        </div>
        <div className="terminal-stat"><small>Last price</small><strong>{market ? "$" + Number(market.price).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"}</strong></div>
        <div className="terminal-stat"><small>24h change</small><strong className={positive ? "market-up" : "market-down"}>{market ? (positive ? "+" : "") + Number(market.changePercent).toFixed(2) + "%" : "—"}</strong></div>
        <div className="terminal-stat terminal-hide"><small>Market feed</small><strong>{data ? "Connected" : "Unavailable"}</strong></div>
      </div>
      <div className="terminal-pair-select" aria-label="Select market">{pairs.map(pair => <button type="button" key={pair} className={pair === symbol ? "active" : ""} aria-pressed={pair === symbol} onClick={() => setSymbol(pair)}>{pair.replace("USDT", "")}/USDT</button>)}</div>
      <div className="terminal-chart-panel">
        <div className="terminal-panel-head"><strong>Market chart</strong><span className="source-label"><i/>Live market</span></div>
        <TradingChart symbol={symbol}/>
      </div>
      <div className="terminal-orders-panel" id="orders">
        <div className="terminal-panel-head"><div className="terminal-tabs" role="tablist" aria-label="Account activity">{tabs.map(value => <button type="button" role="tab" aria-selected={tab === value} key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{value}</button>)}</div></div>
        <div className="orders-empty"><Clock3 size={19}/><strong>{tab === "Funds" ? "Wallet balances are available in Assets" : "No " + tab.toLowerCase() + " to display"}</strong><span>{tab === "Funds" ? "Open your wallet workspace to review account balances." : "This preview does not create or simulate trading activity."}</span></div>
      </div>
    </div>
    <aside className="terminal-side">
      <div className="terminal-side-head"><strong>Market depth</strong><span className="pill">LIVE</span></div>
      <div className="orderbook-columns"><span>Price (USDT)</span><span>Amount</span><span>Total</span></div>
      <div className="depth-levels depth-asks">{asks.slice().reverse().map((level,i)=><div className="depth-row ask" key={i}><span>{Number(level.price).toLocaleString("en-US",{maximumFractionDigits:8})}</span><span>{Number(level.quantity).toFixed(5)}</span><span>{level.total.toLocaleString("en-US",{maximumFractionDigits:2})}</span></div>)}</div>
      <div className="spread-line"><span>Last price</span><strong>{market ? "$" + Number(market.price).toLocaleString("en-US", { maximumFractionDigits: 8 }) : "—"}</strong></div>
      <div className="depth-levels depth-bids">{bids.map((level,i)=><div className="depth-row bid" key={i}><span>{Number(level.price).toLocaleString("en-US",{maximumFractionDigits:8})}</span><span>{Number(level.quantity).toFixed(5)}</span><span>{level.total.toLocaleString("en-US",{maximumFractionDigits:2})}</span></div>)}</div>
      <p className="market-disclaimer">Public market depth reference only. These are not BinX customer orders or executable BinX liquidity.</p>
      <div className="order-entry">
        <div className="terminal-side-head"><strong>Place order</strong><span className="pill-disabled">Unavailable</span></div>
        <div className="order-tabs"><button className="buy" type="button" onClick={() => setOrderNotice("Buy orders are not available yet. BinX will enable order placement after the matching engine, liquidity and risk controls are connected.")}>Buy</button><button className="sell" type="button" onClick={() => setOrderNotice("Sell orders are not available yet. BinX will enable order placement after the matching engine, liquidity and risk controls are connected.")}>Sell</button></div>
        {orderNotice && <p className="order-action-notice" role="status">{orderNotice}</p>}
        <div className="order-disabled" aria-label="Trading is not enabled"><LockKeyhole size={14}/> Trading not enabled</div>
        <p>Order placement stays disabled until BinX&apos;s matching engine, liquidity, risk controls and operational approvals are ready.</p>
      </div>
    </aside>
  </div>;
}
