import Link from "next/link";
import {
  ArrowDownToLine, ArrowLeftRight, ArrowUpRight, CandlestickChart,
  ChartNoAxesCombined, ShieldCheck, Wallet, BookOpen, Globe2,
  Gift, Users, Sparkles, GraduationCap, CircleHelp, Zap, Star
} from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { MarketWatch } from "@/components/market-watch";

const quickActions = [
  { title: "Buy crypto", detail: "Explore spot markets", href: "/markets", icon: ArrowDownToLine },
  { title: "Trade", detail: "Open the trading terminal", href: "/trade", icon: CandlestickChart },
  { title: "Deposit", detail: "View funding options", href: "/assets#deposit", icon: Wallet },
  { title: "Convert", detail: "Compare reference rates", href: "/assets#convert", icon: ArrowLeftRight }
];

const products = [
  { title: "Spot markets", description: "Track prices, compare market moves and find the pairs you follow.", href: "/markets", icon: ChartNoAxesCombined, label: "MARKETS" },
  { title: "Spot trading", description: "Explore charts, market depth references and the trading workspace.", href: "/trade", icon: CandlestickChart, label: "TRADING PREVIEW" },
  { title: "Assets overview", description: "View your authenticated wallet accounts and ledger balances.", href: "/assets", icon: Wallet, label: "YOUR ASSETS" },
  { title: "Learn & Earn", description: "Build practical crypto knowledge with short interactive lessons.", href: "/discover#learn-earn", icon: GraduationCap, label: "LEARNING" },
  { title: "P2P marketplace", description: "A dedicated space for peer-to-peer services as they become available.", href: "/discover#p2p", icon: Users, label: "IN DEVELOPMENT" },
  { title: "Rewards & campaigns", description: "Find official BinX promotions and product announcements.", href: "/discover#promotions", icon: Gift, label: "DISCOVER" }
];

const trending = [
  { symbol: "BTC", name: "Bitcoin", pair: "BTC / USDT", icon: "₿" },
  { symbol: "ETH", name: "Ethereum", pair: "ETH / USDT", icon: "◆" },
  { symbol: "SOL", name: "Solana", pair: "SOL / USDT", icon: "◎" },
  { symbol: "BNB", name: "BNB", pair: "BNB / USDT", icon: "B" }
];

export default function Home() {
  return (
    <main className="bx2-home">
      <ExchangeNav />
      <div className="bx2-shell">
        <section className="bx2-hero">
          <div className="bx2-hero-copy">
            <div className="bx2-eyebrow"><span className="bx2-live-pip" /> THE BINX EXCHANGE EXPERIENCE</div>
            <h1>Your crypto world.<br /><span>All in one place.</span></h1>
            <p className="bx2-hero-lede">Discover digital assets, follow the markets and manage your financial workspace with a clearer, more connected exchange experience.</p>
            <div className="bx2-hero-ctas">
              <Link href="/markets" className="bx2-btn-primary">Explore markets <ArrowUpRight size={17} /></Link>
              <Link href="/auth" className="bx2-btn-secondary">Create an account</Link>
            </div>
            <div className="bx2-proof-row">
              <span><ShieldCheck size={15} /> Security-first account controls</span>
              <span><Globe2 size={15} /> Multi-currency wallet foundation</span>
            </div>
          </div>
          <div className="bx2-hero-aside">
            <div className="bx2-hero-glow" />
            <div className="bx2-market-card-head">
              <div><span className="bx2-card-kicker">MARKET PULSE</span><strong>Markets at a glance</strong></div>
              <Link href="/markets">View all <ArrowUpRight size={14} /></Link>
            </div>
            <div className="bx2-market-card-body"><MarketWatch /></div>
            <div className="bx2-feed-note"><span className="bx2-feed-dot" /> Public market reference feed <span>·</span> Not BinX order-book liquidity</div>
          </div>
        </section>

        <section className="bx2-action-section" aria-label="Quick actions">
          <div className="bx2-section-heading bx2-compact-heading">
            <div><span className="bx2-eyebrow">GET STARTED</span><h2>What would you like to do?</h2></div>
            <span className="bx2-heading-aside">Your most-used shortcuts</span>
          </div>
          <div className="bx2-quick-grid">
            {quickActions.map(item => { const Icon = item.icon; return <Link href={item.href} className="bx2-quick-card" key={item.title}><span className="bx2-quick-icon"><Icon size={20} /></span><span className="bx2-quick-text"><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowUpRight className="bx2-quick-arrow" size={16} /></Link>; })}
          </div>
        </section>

        <section className="bx2-market-section">
          <div className="bx2-section-heading">
            <div><span className="bx2-eyebrow">FOLLOW THE MARKET</span><h2>Popular crypto markets</h2><p>Keep an eye on widely followed digital assets. Prices update from a public market data feed.</p></div>
            <Link href="/markets" className="bx2-link">Explore all markets <ArrowUpRight size={15} /></Link>
          </div>
          <div className="bx2-trending-grid">
            {trending.map((coin, index) => <Link href={"/trade?symbol=" + coin.symbol + "USDT"} className="bx2-trending-card" key={coin.symbol}><div className="bx2-trending-top"><span className={"bx2-coin-mark bx2-coin-" + coin.symbol.toLowerCase()}>{coin.icon}</span><span className="bx2-trend-index">0{index + 1}</span></div><strong>{coin.name}</strong><small>{coin.pair}</small><span className="bx2-trending-action">Open market <ArrowUpRight size={13} /></span></Link>)}
          </div>
        </section>

        <section className="bx2-products-section">
          <div className="bx2-section-heading">
            <div><span className="bx2-eyebrow">THE BINX ECOSYSTEM</span><h2>Everything you need to explore</h2><p>Move between markets, trading, assets and learning from one connected customer experience.</p></div>
          </div>
          <div className="bx2-product-grid">
            {products.map(item => { const Icon = item.icon; return <Link href={item.href} className="bx2-product-card" key={item.title}><div className="bx2-product-top"><span className="bx2-product-icon"><Icon size={20} /></span><span className="bx2-product-label">{item.label}</span></div><h3>{item.title}</h3><p>{item.description}</p><span className="bx2-product-link">Explore <ArrowUpRight size={14} /></span></Link>; })}
          </div>
        </section>

        <section className="bx2-feature-banner">
          <div className="bx2-feature-art"><div className="bx2-feature-orbit bx2-orbit-a" /><div className="bx2-feature-orbit bx2-orbit-b" /><div className="bx2-feature-core">B<span>X</span></div><Sparkles className="bx2-feature-spark" size={22} /></div>
          <div className="bx2-feature-copy"><span className="bx2-eyebrow">MORE THAN A MARKET</span><h2>Discover what’s next on BinX.</h2><p>Explore practical learning, community services and product updates as the BinX ecosystem grows.</p><Link href="/discover" className="bx2-btn-secondary">Explore the ecosystem <ArrowUpRight size={15} /></Link></div>
        </section>

        <section className="bx2-trust-strip">
          <div className="bx2-trust-icon"><ShieldCheck size={23} /></div>
          <div><span className="bx2-eyebrow">BUILT AROUND TRANSPARENCY</span><h2>Know what’s available. Know what’s not.</h2><p>Market prices are public references. Customer balances come from authenticated ledger records. Live order execution is not enabled yet. Funding and withdrawal options, eligibility and review steps are shown in your Assets workspace.</p></div>
          <Link href="/discover#support" className="bx2-trust-link">Help & support <CircleHelp size={15} /></Link>
        </section>
      </div>
      <ExchangeFooter />
    </main>
  );
}
