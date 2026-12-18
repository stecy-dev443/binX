"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, Bell, ChevronDown, CircleHelp, Compass, CreditCard, LayoutDashboard, Menu, Search, Settings2,
  ShieldCheck, Star, Wallet, X
} from "lucide-react";

type Market = {
  symbol: string; name: string; quote: string; price: string;
  changePercent: string; observedAt: string; quoteVolume?: string;
};
type MarketResponse = { source: string; fetchedAt: string; markets: Market[] };
type DepthLevel = [string, string];
type TradePrint = { price: string; qty: string; time: number; isBuyerMaker: boolean };
type CombinedPacket = { stream: string; data: { b?: DepthLevel[]; a?: DepthLevel[]; p?: string; q?: string; T?: number; m?: boolean } };

const fallbackMarkets = [
  { symbol: "BTCUSDT", name: "Bitcoin", quote: "USDT", price: "—", changePercent: "0", observedAt: "" },
  { symbol: "ETHUSDT", name: "Ethereum", quote: "USDT", price: "—", changePercent: "0", observedAt: "" },
  { symbol: "BNBUSDT", name: "BNB", quote: "USDT", price: "—", changePercent: "0", observedAt: "" },
  { symbol: "SOLUSDT", name: "Solana", quote: "USDT", price: "—", changePercent: "0", observedAt: "" },
];

const money = (value: string) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n >= 1000 ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : n.toLocaleString("en-US", { maximumFractionDigits: 6 });
};

export function ExchangeTerminal() {
  const [markets, setMarkets] = useState<Market[]>(fallbackMarkets);
  const [bids, setBids] = useState<DepthLevel[]>([]);
  const [asks, setAsks] = useState<DepthLevel[]>([]);
  const [recentTrades, setRecentTrades] = useState<TradePrint[]>([]);
  const [depthStatus, setDepthStatus] = useState("connecting");
  const [sourceTime, setSourceTime] = useState("");
  const [source, setSource] = useState("Connecting to public market feed");
  const [feedError, setFeedError] = useState(false);
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [timeframe, setTimeframe] = useState("15");
  const [search, setSearch] = useState("");
  const [marketTab, setMarketTab] = useState("USDT");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [tradeSide, setTradeSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState("Limit");
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/markets", { cache: "no-store" });
        if (!response.ok) throw new Error("Feed unavailable");
        const payload = await response.json() as MarketResponse;
        if (!active) return;
        setMarkets(payload.markets);
        const requestedSymbol = new URLSearchParams(window.location.search).get("symbol")?.toUpperCase();
        if (requestedSymbol && payload.markets.some((item) => item.symbol === requestedSymbol)) setSymbol(requestedSymbol);
        setSource(payload.source);
        setSourceTime(payload.fetchedAt);
        setFeedError(false);
      } catch {
        if (active) {
          setFeedError(true);
          setSource("Public market feed unavailable");
        }
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | undefined;
    let retryTimer: number | undefined;
    const streamSymbol = symbol.toLowerCase();
    const connect = () => {
      if (disposed) return;
      setDepthStatus('connecting');
      socket = new WebSocket('wss://stream.binance.com:9443/stream?streams=' + streamSymbol + '@depth20@100ms/' + streamSymbol + '@trade');
      socket.onopen = () => { if (!disposed) { setDepthStatus('live'); setBids([]); setAsks([]); setRecentTrades([]); } };
      socket.onmessage = (event) => {
        if (disposed) return;
        try {
          const packet = JSON.parse(String(event.data)) as CombinedPacket;
          if (packet.stream.includes('@depth')) {
            if (Array.isArray(packet.data.b) && Array.isArray(packet.data.a)) { setBids(packet.data.b); setAsks(packet.data.a); }
          } else if (packet.stream.includes('@trade') && packet.data.p && packet.data.q && packet.data.T) {
            setRecentTrades((current) => [{ price: packet.data.p!, qty: packet.data.q!, time: packet.data.T!, isBuyerMaker: Boolean(packet.data.m) }, ...current].slice(0, 12));
          }
        } catch { setDepthStatus('error'); }
      };
      socket.onerror = () => { if (!disposed) setDepthStatus('reconnecting'); };
      socket.onclose = () => { if (!disposed) { setDepthStatus('reconnecting'); retryTimer = window.setTimeout(connect, 1800); } };
    };
    connect();
    return () => { disposed = true; if (retryTimer !== undefined) window.clearTimeout(retryTimer); socket?.close(); };
  }, [symbol]);
  const selected = markets.find((item) => item.symbol === symbol) ?? fallbackMarkets.find((item) => item.symbol === symbol) ?? fallbackMarkets[0];
  const filtered = useMemo(() => markets.filter((item) =>
    (marketTab === "USDT" || favorites.includes(item.symbol)) &&
    (item.symbol.toLowerCase().includes(search.toLowerCase()) || item.name.toLowerCase().includes(search.toLowerCase()))
  ), [markets, search, marketTab, favorites]);
  const chartUrl = `https://s.tradingview.com/widgetembed/?frameElementId=tradingview_binx&symbol=BINANCE%3A${encodeURIComponent(symbol)}&interval=${timeframe}&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=%2311161c&studies=%5B%5D&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=0&hideideas=1&hide_top_toolbar=1&allow_symbol_change=0&details=0&hotlist=0&calendar=0`;

  return (
    <main className="exchange-shell">
      <header className="exchange-header">
        <div className="exchange-brand-row">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle menu">{mobileMenu ? <X size={20}/> : <Menu size={20}/>}</button>
          <Link href="/" className="exchange-brand"><span className="exchange-brand-mark">B</span><span>Bin<span>X</span></span></Link>
          <nav className="exchange-main-nav">
            <Link className="active" href="/markets">Markets</Link><Link href="/trade">Trade</Link><Link href="/assets">Wallet</Link><Link href="/dashboard">Orders</Link>
          </nav>
        </div>
        <div className="exchange-header-actions">
          <Link className="icon-action" href="/dashboard#support" aria-label="Help and support"><CircleHelp size={18}/></Link>
          <Link className="icon-action" href="/dashboard#activity" aria-label="Account activity"><Bell size={18}/></Link>
          <Link className="exchange-login" href="/auth">Log in</Link>
          <Link className="exchange-register" href="/auth">Sign up</Link>
        </div>
      </header>

      <div className="exchange-ticker">
        <div><span className="ticker-label">MARKET STATUS</span><span className="ticker-live-dot"/><strong>Public market data</strong></div>
        <div><span className="ticker-label">DATA SOURCE</span><strong>{source}</strong></div>
        <div><span className="ticker-label">LAST UPDATE</span><strong>{sourceTime ? new Date(sourceTime).toLocaleTimeString() : "Waiting…"}</strong></div>
        <div className="ticker-disclaimer">Prices are informational, not executable quotes.</div>
      </div>

      {mobileMenu && <div className="mobile-menu-panel"><Link href="/assets"><Wallet size={17}/> Wallet overview</Link><Link href="/auth"><ShieldCheck size={17}/> Account & security</Link><Link href="/markets" onClick={() => setMobileMenu(false)}><Compass size={17}/> Markets</Link></div>}

      <div className="exchange-layout">
        <aside className="exchange-sidebar">
          <div className="sidebar-label">WORKSPACE</div>
          <Link className="sidebar-link" href="/markets"><LayoutDashboard size={17}/> Markets overview</Link>
          <Link className="sidebar-link" href="/trade"><Activity size={17}/> Spot trading</Link>
          <Link className="sidebar-link" href="/assets"><Wallet size={17}/> Assets & wallet</Link>
          <Link className="sidebar-link" href="/dashboard"><CreditCard size={17}/> Orders</Link>
          <div className="sidebar-divider"/>
          <div className="sidebar-label">PREFERENCES</div>
          <Link className="sidebar-link" href="/dashboard"><Settings2 size={17}/> Settings</Link>
          <Link className="sidebar-link" href="/dashboard"><ShieldCheck size={17}/> Security</Link>
          <div className="sidebar-bottom"><div className="sidebar-status-icon"><ShieldCheck size={16}/></div><strong>Security first</strong><p>BinX preview environment. Trading and transfers are not enabled.</p></div>
        </aside>

        <section className="exchange-main">
          <div className="exchange-page-title"><div><div className="exchange-kicker">BINX EXCHANGE</div><h1>Markets overview</h1><p>Explore digital asset markets and monitor public prices.</p></div><div className="market-overview-badge"><span className="ticker-live-dot"/>{feedError ? "Feed offline" : "Market feed"}</div></div>

          <div className="market-stat-grid">
            <div className="market-stat"><span>Selected market</span><strong>{symbol.replace("USDT", "")} / USDT</strong><small>Spot market · Public ticker</small></div>
            <div className="market-stat"><span>Last price</span><strong>{selected ? money(selected.price) : "—"} <em>USDT</em></strong><small>Latest reported ticker price</small></div>
            <div className="market-stat"><span>24h change</span><strong className={Number(selected?.changePercent) >= 0 ? "positive" : "negative"}>{Number(selected?.changePercent) >= 0 ? "+" : ""}{Number(selected?.changePercent ?? 0).toFixed(2)}%</strong><small>Rolling 24-hour change</small></div>
          </div>

          <div className="terminal-grid">
            <section className="terminal-chart-card" id="spot">
              <div className="terminal-market-head">
                <label className="terminal-pair-select" aria-label="Select trading pair">
                  <span className="terminal-coin">{symbol.startsWith("BTC") ? "₿" : symbol.startsWith("ETH") ? "◆" : symbol.startsWith("BNB") ? "B" : "◎"}</span>
                  <span className="terminal-pair-copy"><strong>{symbol.replace("USDT", "")}<small>/ USDT</small></strong><span>{selected?.name ?? "Digital asset"}</span></span>
                  <select aria-label="Choose market pair" value={symbol} onChange={event=>setSymbol(event.target.value)}>{markets.map(item=><option key={item.symbol} value={item.symbol}>{item.symbol.replace("USDT","")} / USDT</option>)}</select>
                  <ChevronDown size={16}/>
                </label>
                <div className="terminal-price-block"><strong>{money(selected?.price ?? "—")}</strong><span className={Number(selected?.changePercent) >= 0 ? "positive" : "negative"}>{Number(selected?.changePercent) >= 0 ? "+" : ""}{Number(selected?.changePercent ?? 0).toFixed(2)}%</span></div>
              </div>
              <div className="binx-chart-brandbar"><div className="binx-chart-brand"><span className="binx-chart-mark">B</span><span><strong>BINX CHART STUDIO</strong><small>PRO MARKET VIEW</small></span></div><div className="binx-chart-meta"><span className="binx-chart-live-dot"/><span>PUBLIC MARKET DATA</span><i/> <span>{symbol.replace("USDT", "")}/USDT</span></div></div>
              <div className="chart-toolbar"><div className="chart-timeframes">{[["1","1m"],["5","5m"],["15","15m"],["60","1h"],["240","4h"],["D","1D"],["W","1W"]].map(([value,label])=><button key={value} className={timeframe===value?"selected":""} onClick={()=>setTimeframe(value)}>{label}</button>)}</div><span className="chart-utc">UTC <ChevronDown size={12}/></span></div>
              <div className="chart-frame"><iframe title={`${symbol} TradingView chart`} src={chartUrl} loading="lazy" allowFullScreen/></div>
              <div className="chart-source-note"><span>Chart provided by TradingView · {symbol.replace("USDT", "")}/USDT on Binance</span><span>Chart timezone: UTC</span></div>
            </section>

            <aside className="order-panel">
              <div className="panel-heading"><strong>Order book</strong><span className={"depth-status " + depthStatus}><span className="depth-status-dot"/>{depthStatus === "live" ? "LIVE · BINANCE" : depthStatus.toUpperCase()}</span></div>
              <p className="depth-disclaimer">Binance public depth reference · Not BinX liquidity</p>
              <div className="depth-columns"><span>Price (USDT)</span><span>Amount ({symbol.replace("USDT","")})</span></div>
              <div className="depth-side asks">{asks.slice(0,8).reverse().map((level,index)=><div className="depth-row" key={"ask-"+index}><strong>{money(level[0])}</strong><span>{Number(level[1]).toFixed(5)}</span></div>)}{asks.length===0 && <div className="depth-loading">Waiting for public depth stream…</div>}</div>
              <div className="depth-spread"><strong>{asks[0] && bids[0] ? money(String(Number(asks[0][0])-Number(bids[0][0]))) : "—"}</strong><span>Spread</span></div>
              <div className="depth-side bids">{bids.slice(0,8).map((level,index)=><div className="depth-row" key={"bid-"+index}><strong>{money(level[0])}</strong><span>{Number(level[1]).toFixed(5)}</span></div>)}{bids.length===0 && <div className="depth-loading">Connecting to market depth…</div>}</div>
              <div className="order-panel-divider"/>
              <div className="panel-heading recent-trades-heading"><strong>Recent trades</strong><span className="depth-status"><span className="depth-status-dot"/> Live prints</span></div>
              <div className="recent-trades-head"><span>Price (USDT)</span><span>Amount</span><span>Time</span></div>
              <div className="recent-trades-list">{recentTrades.slice(0,6).map((trade,index)=><div className="recent-trade-row" key={trade.time+"-"+index}><strong className={trade.isBuyerMaker ? "negative" : "positive"}>{money(trade.price)}</strong><span>{Number(trade.qty).toFixed(5)}</span><time>{new Date(trade.time).toLocaleTimeString()}</time></div>)}{recentTrades.length===0 && <div className="depth-loading">Waiting for trades…</div>}</div>
              <div className="order-panel-divider"/>
              <div className="panel-heading"><strong>Place order</strong><span className="preview-tag">PREVIEW</span></div>
              <div className="trade-side-switch"><button className={tradeSide==="buy"?"buy-active":""} onClick={()=>setTradeSide("buy")}>Buy</button><button className={tradeSide==="sell"?"sell-active":""} onClick={()=>setTradeSide("sell")}>Sell</button></div>
              <div className="order-type-tabs">{["Limit","Market","Stop-limit"].map((type)=><button key={type} className={orderType===type?"selected":""} onClick={()=>setOrderType(type)}>{type}</button>)}</div>
              <label className="order-field-label">Price <span>(USDT)</span></label><div className="order-field"><span>{selected?.price && selected.price !== "—" ? money(selected.price) : "—"}</span><span>USDT</span></div>
              <label className="order-field-label">Amount <span>({symbol.replace("USDT","")})</span></label><div className="order-field"><span className="field-placeholder">0.00</span><span>{symbol.replace("USDT","")}</span></div>
              <div className="order-disabled-note"><ShieldCheck size={15}/> Trading is disabled in this preview.</div>
              <button className={`place-order-disabled ${tradeSide}`} disabled>{tradeSide==="buy"?"Buy":"Sell"} {symbol.replace("USDT","")}</button>
              <p className="order-footnote">Order submission will be enabled after matching, settlement, custody and risk controls pass acceptance testing.</p>
            </aside>
          </div>

          <section className="markets-table-card" id="markets">
            <div className="markets-table-header"><div><div className="exchange-kicker">DISCOVER</div><h2>Market watch</h2></div><div className="markets-search"><Search size={15}/><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search coin or pair"/></div></div>
            <div className="market-tabs"><button className={marketTab==="USDT"?"selected":""} onClick={()=>setMarketTab("USDT")}>USDT markets</button><button className={marketTab==="favorites"?"selected":""} onClick={()=>setMarketTab("favorites")}> <Star size={13}/> Favorites</button></div>
            <div className="market-table-scroll"><table className="market-table"><thead><tr><th>Asset / Pair</th><th>Last price</th><th>24h change</th><th>24h volume</th><th>Source</th><th></th></tr></thead><tbody>
              {filtered.map((item)=><tr key={item.symbol} className={symbol===item.symbol?"row-selected":""} onClick={()=>setSymbol(item.symbol)}><td><span className="table-coin">{item.symbol.startsWith("BTC")?"₿":item.symbol.startsWith("ETH")?"◆":item.symbol.startsWith("BNB")?"B":"◎"}</span><strong>{item.symbol.replace("USDT","")}</strong><span className="table-quote">/ USDT</span></td><td className="table-price">{money(item.price)}</td><td className={Number(item.changePercent)>=0?"positive":"negative"}>{Number(item.changePercent)>=0?"+":""}{Number(item.changePercent).toFixed(2)}%</td><td className="table-price">{item.quoteVolume ? Number(item.quoteVolume).toLocaleString("en-US",{maximumFractionDigits:0}) : "—"}</td><td className="table-source">Binance public ticker</td><td><button aria-label={favorites.includes(item.symbol) ? "Remove favorite" : "Add favorite"} className="favorite-toggle" onClick={(event)=>{event.stopPropagation();setFavorites((current)=>current.includes(item.symbol)?current.filter((value)=>value!==item.symbol):[...current,item.symbol]);}}><Star size={14} fill={favorites.includes(item.symbol)?"currentColor":"none"}/></button><button className="trade-select" onClick={(event)=>{event.stopPropagation();setSymbol(item.symbol);}}>View chart ↗</button></td></tr>)}
              {filtered.length===0 && <tr><td colSpan={6} className="empty-table">No matching markets found.</td></tr>}
            </tbody></table></div>
            <div className="table-footnote">Public market ticker data only. Volume, spread, market depth and executable quotes are not currently connected.</div>
          </section>

          <section className="activity-preview" id="activity"><div><div className="exchange-kicker">YOUR ACTIVITY</div><h2>Orders & trade history</h2><p>When spot trading is implemented, your open orders and completed trades will appear here.</p></div><span className="preview-tag">COMING WITH SPOT ENGINE</span></section>
          <footer className="exchange-footer" id="security"><span>© {new Date().getFullYear()} BinX · Trade Beyond Limits</span><span><ShieldCheck size={13}/> Development preview · No live trading</span></footer>
        </section>
      </div>
    </main>
  );
}
