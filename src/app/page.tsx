import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bitcoin, ChartNoAxesCombined, CircleHelp, Gift, ShieldCheck, Sparkles, Wallet, Zap, Plus, Send, ChevronRight, Flame, Star, Layers3 } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { MarketWatch } from "@/components/market-watch";

const quickMarkets = [
  { pair: "BTC / USDT", name: "Bitcoin", mark: "₿" },
  { pair: "ETH / USDT", name: "Ethereum", mark: "Ξ" },
  { pair: "BNB / USDT", name: "BNB", mark: "◆" },
  { pair: "SOL / USDT", name: "Solana", mark: "◎" },
];

const serviceCards = [
  { icon: ChartNoAxesCombined, title: "Spot", desc: "Explore markets and the trading terminal.", href: "/trade", label: "TRADE" },
  { icon: ArrowRight, title: "Convert", desc: "Review indicative conversion references.", href: "/markets", label: "CONVERT" },
  { icon: Wallet, title: "Wallet", desc: "View your authenticated asset accounts.", href: "/assets", label: "ASSETS" },
  { icon: Gift, title: "Rewards Hub", desc: "Discover campaigns and voucher updates.", href: "/rewards", label: "REWARDS" },
];

export default function Home() {
  return <main className="exchange-home bx-home-v2 bx-app-home">
    <ExchangeNav />
    <div className="bx-home-wrap">
      <section className="bx-account-overview">
        <div className="bx-account-heading"><div><span className="bx-home-overline">YOUR BINX ACCOUNT</span><h1>Welcome back</h1><p>Your markets, wallet and rewards — all in one place.</p></div><Link href="/auth" className="bx-account-login">Log in / Sign up <ArrowUpRight size={14}/></Link></div>
        <div className="bx-account-value-row">
          <div className="bx-account-value"><span>Est. Total Value (BTC) <span className="bx-account-eye">◉</span></span><strong>Sign in to view</strong><small>Portfolio values are only shown from your authenticated ledger.</small><div className="bx-account-pnl">Today's PNL <b>—</b></div></div>
          <Link href="/dashboard" className="bx-account-add"><Plus size={17}/> Add Funds</Link>
        </div>
        <div className="bx-account-note"><ShieldCheck size={14}/> No sample balances or fabricated profit figures are displayed.</div>
      </section>

      <section className="bx-home-promo-row bx-home-promo-featured">
        <Link href="/rewards" className="bx-promo-card bx-promo-rewards"><span className="bx-promo-icon"><Gift size={19}/></span><div><small>BINX REWARDS</small><strong>Rewards Hub is getting ready</strong><span>Explore campaigns and vouchers <ArrowUpRight size={13}/></span></div><Sparkles className="bx-promo-art" size={56}/></Link>
      </section>

      <section className="bx-home-utility-row">
        <Link href="/assets" className="bx-home-send-card"><div className="bx-home-send-head"><span>Send Money</span><ArrowUpRight size={15}/></div><h2>Send crypto and<br/>manage your wallet</h2><p>Open your asset workspace and review available account services.</p><div className="bx-home-send-foot"><span><Send size={15}/> Wallet & transfers</span><ChevronRight size={17}/></div></Link>
        <Link href="/markets" className="bx-home-market-feature"><div><span className="bx-home-overline">MARKET DISCOVERY</span><h2>Explore the market</h2><p>Track public crypto prices and market activity.</p><span className="bx-home-feature-link">View markets <ArrowUpRight size={13}/></span></div><ChartNoAxesCombined size={42}/></Link>
      </section>

      <section className="bx-home-market-section">
        <div className="bx-home-market-tabs"><div><Link href="/markets" className="selected"><Star size={15}/> Favorites</Link><Link href="/markets"><Flame size={15}/> Hot</Link><Link href="/markets">New</Link><Link href="/markets">Gainers</Link></div><Link href="/markets" className="bx-market-all">All markets <ArrowUpRight size={13}/></Link></div>
        <div className="bx-home-market-categories"><span className="selected">Crypto</span><span>Futures <i>Preview</i></span><span>US Stocks <i>Preview</i></span></div>
        <div className="bx-home-section-heading"><div><span className="bx-home-overline">NAME</span></div><span>LAST PRICE / 24H</span></div>
        <div className="bx-home-market-grid">{quickMarkets.map((m)=><Link href="/markets" className="bx-home-market-card" key={m.pair}><span className="bx-home-coin">{m.mark}</span><span className="bx-home-market-name"><strong>{m.pair}</strong><small>{m.name}</small></span><span className="bx-home-market-price">View live price<small>Open market <ArrowUpRight size={11}/></small></span></Link>)}</div>
        <div className="bx-home-data-disclaimer">External public market reference only · Not BinX liquidity or an executable quote.</div>
        <div className="bx-home-market-watch"><div className="bx-home-panel-top"><div><span className="bx-home-overline">LIVE MARKET REFERENCE</span><strong>Market watch</strong></div><Link href="/markets">View all <ArrowUpRight size={13}/></Link></div><MarketWatch/><div className="bx-home-feed-note"><i/> External public market feed · Reference only</div></div>
      </section>

      <section className="bx-home-services">
        <div className="bx-home-section-heading"><div><span className="bx-home-overline">DISCOVER BINX</span><h2>Explore products</h2><p>Move between market tools, assets and platform services.</p></div></div>
        <div className="bx-home-service-grid">{serviceCards.map((item)=>{const Icon=item.icon;return <Link href={item.href} className="bx-home-service-card" key={item.title}><span className="bx-home-service-icon"><Icon size={20}/></span><small>{item.label}</small><h3>{item.title}</h3><p>{item.desc}</p><span className="bx-home-card-arrow">Explore <ArrowUpRight size={14}/></span></Link>})}</div>
      </section>

      <section className="bx-home-bottom-banner"><div className="bx-home-bottom-icon"><ShieldCheck size={22}/></div><div><span className="bx-home-overline">BUILT FOR TRANSPARENCY</span><h2>Clarity at every step.</h2><p>BinX is in development preview. Live trading, deposits, withdrawals and reward issuance are not enabled. Product availability is shown honestly as integrations are completed.</p></div><Link href="/dashboard">Platform status <ArrowUpRight size={14}/></Link></section>
      <section className="bx-home-help"><div><CircleHelp size={17}/><strong>Need help?</strong><span>Explore the platform and learn what is currently available.</span></div><Link href="/markets">Start exploring <ArrowRight size={14}/></Link></section>
    </div>
    <ExchangeFooter/>
  </main>;
}
