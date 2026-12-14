"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Clock3, Info, Layers3, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import "./futures.css";

type Level = [string, string];
type Print = { price: string; qty: string; time: number; buyerMaker: boolean };
type Packet = { stream: string; data: Record<string, unknown> };
const CONTRACTS = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT"];
const fmt = (value: string | number, digits = 2) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—";
};

export default function FuturesPage() {
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [lastPrice, setLastPrice] = useState("—");
  const [change, setChange] = useState("0");
  const [markPrice, setMarkPrice] = useState("—");
  const [indexPrice, setIndexPrice] = useState("—");
  const [funding, setFunding] = useState("—");
  const [fundingAt, setFundingAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [bids, setBids] = useState<Level[]>([]);
  const [asks, setAsks] = useState<Level[]>([]);
  const [prints, setPrints] = useState<Print[]>([]);
  const [feed, setFeed] = useState("connecting");
  const [side, setSide] = useState("long");
  const [orderType, setOrderType] = useState("Limit");
  const [marginMode, setMarginMode] = useState("Cross");
  const [leverage, setLeverage] = useState("5");
  const [amount, setAmount] = useState("");
  const [activeTab, setActiveTab] = useState("Positions");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | undefined;
    let retry: number | undefined;
    const pair = symbol.toLowerCase();
    const connect = () => {
      if (disposed) return;
      setFeed("connecting");
      socket = new WebSocket("wss://fstream.binance.com/stream?streams=" + pair + "@depth20@100ms/" + pair + "@trade/" + pair + "@markPrice@1s/" + pair + "@ticker");
      socket.onopen = () => { if (!disposed) setFeed("live"); };
      socket.onmessage = event => {
        if (disposed) return;
        try {
          const packet = JSON.parse(String(event.data)) as Packet;
          const d = packet.data;
          if (packet.stream.includes("@depth")) {
            if (Array.isArray(d.b) && Array.isArray(d.a)) { setBids(d.b as Level[]); setAsks(d.a as Level[]); }
          } else if (packet.stream.includes("@trade")) {
            if (typeof d.p === "string" && typeof d.q === "string" && typeof d.T === "number") {
              setPrints(current => [{ price: d.p as string, qty: d.q as string, time: d.T as number, buyerMaker: Boolean(d.m) }, ...current].slice(0, 14));
            }
          } else if (packet.stream.includes("@markPrice")) {
            if (typeof d.p === "string") setMarkPrice(d.p);
            if (typeof d.i === "string") setIndexPrice(d.i);
            if (typeof d.r === "string") setFunding(d.r);
            if (typeof d.T === "number") setFundingAt(d.T);
          } else if (packet.stream.includes("@ticker")) {
            if (typeof d.c === "string") setLastPrice(d.c);
            if (typeof d.P === "string") setChange(d.P);
          }
        } catch { /* retain last valid public feed values */ }
      };
      socket.onerror = () => { if (!disposed) setFeed("reconnecting"); };
      socket.onclose = () => { if (!disposed) { setFeed("reconnecting"); retry = window.setTimeout(connect, 1800); } };
    };
    setBids([]); setAsks([]); setPrints([]);
    setLastPrice("—"); setMarkPrice("—"); setIndexPrice("—"); setFunding("—");
    connect();
    return () => { disposed = true; if (retry !== undefined) window.clearTimeout(retry); socket?.close(); };
  }, [symbol]);

  const spread = useMemo(() => bids[0] && asks[0] ? Number(asks[0][0]) - Number(bids[0][0]) : NaN, [bids, asks]);
  const countdown = fundingAt ? Math.max(0, Math.floor((fundingAt - now) / 1000)) : 0;
  const chartUrl = "https://s.tradingview.com/widgetembed/?frameElementId=binx_futures_chart&symbol=BINANCE%3A" + encodeURIComponent(symbol + ".P") + "&interval=15&hidesidetoolbar=0&symboledit=0&saveimage=0&toolbarbg=%230b0e11&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&hideideas=1&allow_symbol_change=0&details=0&hotlist=0&calendar=0";

  return <main className="bx-futures-page">
    <ExchangeNav/>
    <div className="bx-futures-wrap">
      <div className="bx-futures-breadcrumb"><Link href="/">BinX</Link><span>/</span><Link href="/trade">Trade</Link><span>/</span>USDⓈ-M Futures</div>
      <header className="bx-futures-top">
        <div className="bx-futures-title"><span className="bx-futures-kicker">DERIVATIVES WORKSPACE</span><h1>USDⓈ-M Futures</h1><p>Perpetual contract market reference and trading workspace preview.</p></div>
        <label className="bx-futures-contract"><select aria-label="Select futures contract" value={symbol} onChange={e=>setSymbol(e.target.value)}>{CONTRACTS.map(pair=><option key={pair} value={pair}>{pair.replace("USDT","")} / USDT</option>)}</select><ChevronDown size={15}/></label>
      </header>

      <section className="bx-futures-market-strip">
        <div className="bx-futures-primary-price"><span>{symbol.replace("USDT","")} / USDT <small>Perpetual</small></span><strong>{fmt(lastPrice,6)}</strong><em className={Number(change)>=0?"up":"down"}>{Number(change)>=0?"+":""}{fmt(change)}%</em></div>
        <div><span>Mark Price</span><strong>{fmt(markPrice,6)}</strong></div>
        <div><span>Index Price</span><strong>{fmt(indexPrice,6)}</strong></div>
        <div><span>24h Change</span><strong className={Number(change)>=0?"up":"down"}>{Number(change)>=0?"+":""}{fmt(change)}%</strong></div>
        <div><span>Funding / Countdown</span><strong>{funding==="—"?"—":(Number(funding)*100).toFixed(4)+"%"} <small>{fundingAt?Math.floor(countdown/3600)+"h "+Math.floor((countdown%3600)/60)+"m":"—"}</small></strong></div>
        <div className="bx-futures-feed"><i className={feed}/>{feed==="live"?"LIVE PUBLIC FEED":feed.toUpperCase()}</div>
      </section>

      <div className="bx-futures-grid">
        <section className="bx-futures-chart panel">
          <div className="bx-futures-panel-head"><div><strong>{symbol.replace("USDT","")}/USDT Perpetual</strong><span>TradingView · Binance public contract reference</span></div><button type="button" aria-label="Chart settings"><SlidersHorizontal size={16}/></button></div>
          <div className="bx-futures-chart-frame"><iframe title={symbol+" perpetual futures chart"} src={chartUrl} loading="lazy"/></div>
          <div className="bx-futures-chart-foot"><span>Chart timezone: UTC</span><span>External chart · Not BinX execution</span></div>
        </section>

        <aside className="bx-futures-book panel">
          <div className="bx-futures-panel-head"><strong>Order Book</strong><span className="bx-futures-live-label"><i/> PUBLIC</span></div>
          <div className="bx-futures-book-cols"><span>Price (USDT)</span><span>Qty</span></div>
          <div className="bx-futures-asks">{asks.slice(0,10).reverse().map((l,i)=><div key={"a"+i}><b>{fmt(l[0],6)}</b><span>{fmt(l[1],4)}</span></div>)}</div>
          <div className="bx-futures-mid"><strong>{fmt(lastPrice,6)}</strong><span>Spread {Number.isFinite(spread)?fmt(spread,6):"—"}</span></div>
          <div className="bx-futures-bids">{bids.slice(0,10).map((l,i)=><div key={"b"+i}><b>{fmt(l[0],6)}</b><span>{fmt(l[1],4)}</span></div>)}</div>
          {bids.length===0&&<div className="bx-futures-wait">Waiting for public depth…</div>}
          <div className="bx-futures-book-note">Binance Futures depth stream · Not BinX liquidity</div>
        </aside>

        <section className="bx-futures-order panel">
          <div className="bx-futures-panel-head"><strong>Place Order</strong><span className="bx-futures-preview">PREVIEW ONLY</span></div>
          <div className="bx-futures-margin-switch"><button className={marginMode==="Cross"?"selected":""} onClick={()=>setMarginMode("Cross")}>Cross</button><button className={marginMode==="Isolated"?"selected":""} onClick={()=>setMarginMode("Isolated")}>Isolated</button><span>Margin mode · local preview</span></div>
          <label className="bx-futures-leverage">Leverage <select value={leverage} onChange={e=>setLeverage(e.target.value)}>{["1","2","3","5","10","20","50","100"].map(x=><option key={x} value={x}>{x}x</option>)}</select></label>
          <div className="bx-futures-side"><button className={side==="long"?"long selected":"long"} onClick={()=>setSide("long")}>Open Long</button><button className={side==="short"?"short selected":"short"} onClick={()=>setSide("short")}>Open Short</button></div>
          <div className="bx-futures-order-types">{["Limit","Market","Stop Market"].map(x=><button key={x} onClick={()=>setOrderType(x)} className={orderType===x?"selected":""}>{x}</button>)}</div>
          {orderType!=="Market"&&<label className="bx-futures-input-label">Price (USDT)<input value={markPrice==="—"?"":fmt(markPrice,6)} readOnly placeholder="Waiting for mark price"/></label>}
          <label className="bx-futures-input-label">Order size (USDT)<input value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9.]/g,""))} inputMode="decimal" placeholder="Enter order size"/></label>
          <div className="bx-futures-balance-row"><span>Available balance</span><strong>— <small>USDT</small></strong></div>
          <button className="bx-futures-submit" disabled>{side==="long"?"Open Long":"Open Short"} · Unavailable</button>
          <p className="bx-futures-risk-note"><ShieldCheck size={14}/> No order can be submitted. BinX has no futures matching, margin or liquidation engine.</p>
        </section>

        <section className="bx-futures-trades panel">
          <div className="bx-futures-panel-head"><strong>Market Trades</strong><span className="bx-futures-live-label"><i/> LIVE REFERENCE</span></div>
          <div className="bx-futures-book-cols three"><span>Price (USDT)</span><span>Qty</span><span>Time</span></div>
          <div className="bx-futures-trade-list">{prints.slice(0,12).map((p,i)=><div key={p.time+"-"+i}><b className={p.buyerMaker?"down":"up"}>{fmt(p.price,6)}</b><span>{fmt(p.qty,5)}</span><time>{new Date(p.time).toLocaleTimeString()}</time></div>)}{prints.length===0&&<div className="bx-futures-wait">Waiting for public trades…</div>}</div>
          <div className="bx-futures-book-note">External Binance Futures public trade stream.</div>
        </section>
      </div>

      <section className="bx-futures-positions panel">
        <div className="bx-futures-tabs">{["Positions","Open Orders","Order History","Trade History","Assets"].map(t=><button key={t} onClick={()=>setActiveTab(t)} className={activeTab===t?"selected":""}>{t}</button>)}</div>
        <div className="bx-futures-empty"><Layers3 size={24}/><strong>{activeTab==="Positions"?"No BinX futures positions":activeTab+" unavailable"}</strong><p>{activeTab==="Positions"?"Positions will appear here only after the BinX derivatives engine is implemented and connected.":"Customer "+activeTab.toLowerCase()+" are not available in this preview."}</p></div>
      </section>

      <section className="bx-futures-disclosure"><Info size={17}/><p><strong>Important:</strong> Prices, depth, funding and trade prints are public Binance Futures reference data. They are not BinX quotes, customer positions or executable liquidity. Leverage controls are illustrative local settings only. Futures trading is disabled.</p><Link href="/markets">Spot markets <ArrowUpRight size={14}/></Link></section>
      <div className="bx-futures-bottom"><span><Clock3 size={13}/> Feed timestamps are exchange-generated.</span><span><ShieldCheck size={13}/> Development preview · No live derivatives</span></div>
    </div>
    <ExchangeFooter/>
  </main>;
}
