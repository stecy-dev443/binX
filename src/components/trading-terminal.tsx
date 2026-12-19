"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { DemoTradingPanel } from "@/components/demo-trading-panel";
import { TradingChart } from "@/components/trading-chart";

type Market = { symbol: string; name: string; price: string; changePercent: string; observedAt: string };
type MarketResponse = { markets: Market[]; fetchedAt: string };
type DepthLevel = { price: string; quantity: string; total: number };
type RecentTrade = { id: string; price: string; quantity: string; time: number; buyerMaker: boolean };
type DemoFill = { id:string; symbol:string; side:"buy"|"sell"; quantity:string|number; reference_price:string|number; created_at:string };

const pairs = ["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","ADAUSDT","DOGEUSDT","TRXUSDT","LINKUSDT","AVAXUSDT","DOTUSDT","LTCUSDT","BCHUSDT","GRAMUSDT","SUIUSDT","NEARUSDT"];
const activityTabs = ["Open orders", "Order history", "Trade history", "Funds"];

function price(value: string | number, maximumFractionDigits = 8) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("en-US", { maximumFractionDigits }) : "—";
}

export function TradingTerminal() {
  const params = useSearchParams();
  const requested = params.get("symbol")?.toUpperCase() ?? "BTCUSDT";
  const [symbol, setSymbol] = useState(pairs.includes(requested) ? requested : "BTCUSDT");
  const [data, setData] = useState<MarketResponse | null>(null);
  const [tab, setTab] = useState(activityTabs[0]);
  const [marketSearch, setMarketSearch] = useState("");
  const [rightTab, setRightTab] = useState<"markets" | "trades">("markets");
  const [bids, setBids] = useState<DepthLevel[]>([]);
  const [asks, setAsks] = useState<DepthLevel[]>([]);
  const [trades, setTrades] = useState<RecentTrade[]>([]);
  const [demoFills, setDemoFills] = useState<DemoFill[]>([]);
  const [socketState, setSocketState] = useState<"connecting" | "live" | "offline">("connecting");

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
    let socket: WebSocket | null = null;
    let retry: number | undefined;
    let delay = 1500;
    const connect = () => {
      if (!active) return;
      try {
        socket = new WebSocket("wss://stream.binance.com:9443/stream?streams=" + pairs.map(pair => pair.toLowerCase() + "@ticker").join("/"));
        socket.onmessage = event => {
          try {
            const ticker = (JSON.parse(String(event.data)) as { data?: { s: string; c: string; P: string; E: number } }).data;
            if (!ticker || !active) return;
            setData(previous => previous ? {
              ...previous,
              markets: previous.markets.map(item => item.symbol === ticker.s
                ? { ...item, price: ticker.c, changePercent: ticker.P, observedAt: new Date(ticker.E).toISOString() }
                : item),
              fetchedAt: new Date().toISOString()
            } : previous);
          } catch { /* Ignore malformed public ticker frames. */ }
        };
        socket.onopen = () => { delay = 1500; setSocketState("live"); };
        socket.onclose = () => {
          if (active) {
            setSocketState("offline");
            retry = window.setTimeout(connect, delay);
            delay = Math.min(delay * 1.8, 15000);
          }
        };
        socket.onerror = () => socket?.close();
      } catch {
        setSocketState("offline");
        retry = window.setTimeout(connect, delay);
      }
    };
    connect();
    return () => { active = false; if (retry) window.clearTimeout(retry); socket?.close(); };
  }, []);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let retry: number | undefined;
    let delay = 1500;
    const connect = () => {
      if (!active) return;
      try {
        socket = new WebSocket("wss://stream.binance.com:9443/ws/" + symbol.toLowerCase() + "@depth20@100ms");
        socket.onmessage = event => {
          try {
            const payload = JSON.parse(String(event.data)) as { bids?: string[][]; asks?: string[][] };
            if (!active) return;
            const map = (levels: string[][]) => levels.slice(0, 10).map(level => ({
              price: level[0], quantity: level[1], total: Number(level[0]) * Number(level[1])
            }));
            setBids(map(payload.bids ?? []));
            setAsks(map(payload.asks ?? []));
          } catch { /* Ignore malformed depth frames. */ }
        };
        socket.onopen = () => { delay = 1500; };
        socket.onclose = () => {
          if (active) {
            retry = window.setTimeout(connect, delay);
            delay = Math.min(delay * 1.8, 15000);
          }
        };
        socket.onerror = () => socket?.close();
      } catch { retry = window.setTimeout(connect, delay); }
    };
    connect();
    return () => { active = false; if (retry) window.clearTimeout(retry); socket?.close(); };
  }, [symbol]);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let retry: number | undefined;
    let delay = 1500;
    const connect = () => {
      if (!active) return;
      try {
        socket = new WebSocket("wss://stream.binance.com:9443/ws/" + symbol.toLowerCase() + "@trade");
        socket.onmessage = event => {
          try {
            const trade = JSON.parse(String(event.data)) as { t: number; p: string; q: string; T: number; m: boolean };
            if (!active) return;
            setTrades(previous => [{ id: String(trade.t), price: trade.p, quantity: trade.q, time: trade.T, buyerMaker: trade.m }, ...previous].slice(0, 24));
          } catch { /* Ignore malformed trade frames. */ }
        };
        socket.onopen = () => { delay = 1500; };
        socket.onclose = () => {
          if (active) {
            retry = window.setTimeout(connect, delay);
            delay = Math.min(delay * 1.8, 15000);
          }
        };
        socket.onerror = () => socket?.close();
      } catch { retry = window.setTimeout(connect, delay); }
    };
    connect();
    return () => { active = false; if (retry) window.clearTimeout(retry); socket?.close(); };
  }, [symbol]);

  const market = data?.markets.find(item => item.symbol === symbol);
  const positive = Number(market?.changePercent ?? 0) >= 0;
  const filteredMarkets = useMemo(() => (data?.markets ?? []).filter(item => {
    const query = marketSearch.trim().toLowerCase();
    return !query || item.symbol.toLowerCase().includes(query) || item.name.toLowerCase().includes(query);
  }), [data?.markets, marketSearch]);
  const handleDemoTrades = useCallback((fills: DemoFill[]) => setDemoFills(fills), []);
  const bestBid = bids[0]?.price;
  const bestAsk = asks[0]?.price;
  const spread = bestBid && bestAsk ? Number(bestAsk) - Number(bestBid) : null;

  return <div className="terminal-exchange">
    <div className="terminal-pairbar">
      <div className="terminal-pair">
        <span className="market-coin">{symbol === "BTCUSDT" ? "₿" : symbol === "ETHUSDT" ? "◆" : symbol === "BNBUSDT" ? "B" : "◎"}</span>
        <div><strong>{symbol.replace("USDT", "")} / USDT <span className="terminal-pair-caret">⌄</span></strong><small>BinX Spot · Public market reference</small></div>
      </div>
      <div className="terminal-stat"><small>Last price</small><strong>{market ? "$" + price(market.price, 2) : "—"}</strong></div>
      <div className="terminal-stat"><small>24h change</small><strong className={positive ? "market-up" : "market-down"}>{market ? (positive ? "+" : "") + Number(market.changePercent).toFixed(2) + "%" : "—"}</strong></div>
      <div className="terminal-stat terminal-hide"><small>24h high / low</small><strong>— / —</strong></div>
      <div className="terminal-stat terminal-hide"><small>Market feed</small><strong className="terminal-feed-state"><i className={socketState}/>{socketState === "live" ? "Live" : socketState === "connecting" ? "Connecting" : "Reconnecting"}</strong></div>
    </div>

    <div className="terminal-workspace">
      <aside className="terminal-left">
        <div className="terminal-panel-head"><strong>Order book</strong><span className="terminal-book-unit">USDT</span></div>
        <div className="orderbook-columns"><span>Price (USDT)</span><span>Amount</span><span>Total</span></div>
        <div className="depth-levels depth-asks">{asks.slice().reverse().map((level, index) =>
          <div className="depth-row ask" key={"a" + index}><span>{price(level.price)}</span><span>{price(level.quantity, 5)}</span><span>{price(level.total, 2)}</span></div>
        )}</div>
        <div className="spread-line terminal-spread"><div><small>Spread</small><strong>{spread === null ? "—" : "$" + price(spread, 6)}</strong></div><strong>{market ? "$" + price(market.price, 2) : "—"}</strong></div>
        <div className="depth-levels depth-bids">{bids.map((level, index) =>
          <div className="depth-row bid" key={"b" + index}><span>{price(level.price)}</span><span>{price(level.quantity, 5)}</span><span>{price(level.total, 2)}</span></div>
        )}</div>
        <div className="terminal-depth-foot"><i/> Live public depth · Not BinX liquidity</div>
      </aside>

      <section className="terminal-center">
        <div className="terminal-chart-panel">
          <div className="terminal-panel-head"><strong>Price chart</strong><span className="source-label"><i/> Public market feed</span></div>
          <TradingChart symbol={symbol}/>
        </div>
        <div className="trading-modes-grid"><DemoTradingPanel symbol={symbol} marketPrice={market?.price ?? null} onTrades={handleDemoTrades}/></div>
      </section>

      <aside className="terminal-right">
        <div className="terminal-right-tabs">
          <button type="button" className={rightTab === "markets" ? "active" : ""} onClick={() => setRightTab("markets")}>Markets</button>
          <button type="button" className={rightTab === "trades" ? "active" : ""} onClick={() => setRightTab("trades")}>Market trades</button>
        </div>
        {rightTab === "markets" ? <>
          <label className="terminal-market-search"><Search size={14}/><input value={marketSearch} onChange={event => setMarketSearch(event.target.value)} placeholder="Search coin / pair"/></label>
          <div className="terminal-market-head"><span>Pair</span><span>Last price</span><span>24h</span></div>
          <div className="terminal-market-list">{filteredMarkets.map(item => {
            const up = Number(item.changePercent) >= 0;
            return <button type="button" key={item.symbol} className={item.symbol === symbol ? "active" : ""} onClick={() => setSymbol(item.symbol)}>
              <span><strong>{item.symbol.replace("USDT", "")}</strong><small>/ USDT</small></span>
              <strong>{price(item.price, 4)}</strong>
              <em className={up ? "market-up" : "market-down"}>{up ? "+" : ""}{Number(item.changePercent).toFixed(2)}%</em>
            </button>;
          })}{filteredMarkets.length === 0 && <div className="terminal-no-markets">No matching pairs</div>}</div>
        </> : <>
          <div className="terminal-market-head terminal-trades-head"><span>Price (USDT)</span><span>Amount</span><span>Time</span></div>
          <div className="terminal-recent-trades">{trades.map(trade =>
            <div key={trade.id}><strong className={trade.buyerMaker ? "market-down" : "market-up"}>{price(trade.price, 6)}</strong><span>{price(trade.quantity, 5)}</span><time>{new Date(trade.time).toLocaleTimeString("en-GB", { hour12: false })}</time></div>
          )}{trades.length === 0 && <div className="terminal-no-markets">Waiting for public trades…</div>}</div>
        </>}
        <div className="terminal-right-foot">Market data is sourced from public Binance streams. It is not BinX order flow.</div>
      </aside>
    </div>

    <div className="terminal-orders-panel" id="orders">
      <div className="terminal-panel-head"><div className="terminal-tabs" role="tablist" aria-label="Account activity">{activityTabs.map(value =>
        <button type="button" role="tab" aria-selected={tab === value} key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{value}</button>
      )}</div><span className="terminal-orders-filter">Spot</span></div>
      {tab === "Open orders" ? (() => {
        const grouped = new Map<string,{quantity:number;cost:number}>();
        [...demoFills].reverse().forEach(fill => {
          const current = grouped.get(fill.symbol) ?? {quantity:0,cost:0};
          const qty=Number(fill.quantity), px=Number(fill.reference_price);
          if (!Number.isFinite(qty)||!Number.isFinite(px)||qty<=0||px<=0) return;
          if (fill.side==="buy") { current.cost += qty*px; current.quantity += qty; }
          else if (current.quantity>0) { const sold=Math.min(qty,current.quantity); const avg=current.cost/current.quantity; current.quantity-=sold; current.cost=Math.max(0,current.cost-sold*avg); }
          grouped.set(fill.symbol,current);
        });
        const positions=[...grouped.entries()].filter(([,v])=>v.quantity>0.000000001);
        return positions.length ? <div className="demo-positions-table"><div className="demo-position-head"><span>Pair</span><span>Amount</span><span>Entry price</span><span>Mark price</span><span>Unrealised P&L</span></div>{positions.map(([pair,v])=>{const current=Number(data?.markets.find(x=>x.symbol===pair)?.price);const entry=v.cost/v.quantity;const pnl=Number.isFinite(current)?(current-entry)*v.quantity:null;const pct=Number.isFinite(current)&&entry>0?(current-entry)/entry*100:null;return <div className="demo-position-row" key={pair}><strong>{pair.replace("USDT","")}/USDT</strong><span>{price(v.quantity,8)}</span><span>${price(entry,2)}</span><span>{Number.isFinite(current)?"$"+price(current,2):"—"}</span><strong className={pnl===null?"":pnl>=0?"market-up":"market-down"}>{pnl===null?"—":(pnl>=0?"+":"-")+"$"+price(Math.abs(pnl),4)} <small>{pct===null?"":(pct>=0?"+":"")+pct.toFixed(2)+"%"}</small></strong></div>})}</div> : <div className="orders-empty"><strong>No open positions</strong><span>Your demo positions will appear here after a buy.</span></div>;
      })() : tab === "Funds" ? <div className="orders-empty"><strong>Demo funds are shown above</strong><span>Your demo balance is separate from your customer wallet.</span></div> : demoFills.length ? <div className="demo-activity-table"><div className="demo-activity-head"><span>Pair</span><span>Side</span><span>Filled amount</span><span>Price</span><span>Time</span></div>{demoFills.map(fill=><div className="demo-activity-row" key={fill.id}><strong>{fill.symbol.replace("USDT","")}/USDT</strong><b className={fill.side==="buy"?"market-up":"market-down"}>{fill.side.toUpperCase()}</b><span>{price(fill.quantity,8)}</span><span>${price(fill.reference_price,2)}</span><time>{new Date(fill.created_at).toLocaleString()}</time></div>)}</div> : <div className="orders-empty"><strong>No demo trades yet</strong><span>Your completed demo fills will appear here.</span></div>}
    </div>
    
  </div>;
}
