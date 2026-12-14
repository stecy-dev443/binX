import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bitcoin, ChartNoAxesCombined, CircleHelp, Gift, Globe2, ShieldCheck, Sparkles, Wallet, Zap } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { MarketWatch } from "@/components/market-watch";

const quickMarkets = [
  { pair: "BTC / USDT", name: "Bitcoin", price: "Public market feed", change: "+", tone: "neutral", mark: "₿" },
  { pair: "ETH / USDT", name: "Ethereum", price: "Public market feed", change: "+", tone: "neutral", mark: "Ξ" },
  { pair: "BNB / USDT", name: "BNB", price: "Public market feed", change: "+", tone: "neutral", mark: "◆" },
  { pair: "SOL / USDT", name: "Solana", price: "Public market feed", change: "+", tone: "neutral", mark: "◎" },
];

const serviceCards = [
  { icon: ChartNoAxesCombined, title: "Spot", desc: "Explore markets and the trading terminal.", href: "/trade", label: "MARKETS" },
  { icon: ArrowRight, title: "Convert", desc: "Review indicative conversion references.", href: "/markets", label: "CONVERSION" },
  { icon: Wallet, title: "Wallet", desc: "View your authenticated asset accounts.", href: "/assets", label: "ASSETS" },
  { icon: Gift, title: "Rewards Hub", desc: "Discover campaigns and voucher updates.", href: "/rewards", label: "REWARDS" },
];

export default function Home() {
  return <main className="exchange-home bx-home-v2">
    <ExchangeNav />
    <div className="bx-home-wrap">
      <section className="bx-home-hero">
        <div className="bx-home-hero-copy">
          <div className="bx-home-kicker"><span/> THE DIGITAL ASSET MARKETPLACE</div>
          <h1>One platform.<br/><em>More ways to move.</em></h1>
          <p>Explore crypto markets, discover products and manage your assets in one connected workspace.</p>
          <div className="bx-home-hero-actions"><Link href="/auth" className="bx-home-primary">Create account <ArrowUpRight size={16}/></Link><Link href="/markets" className="bx-home-secondary">Explore markets</Link></div>
          <div className="bx-home-proof"><span><ShieldCheck size={15}/> Account-first security</span><span><Globe2 size={15}/> Multi-currency foundation</span></div>
        </div>
        <div className="bx-home-hero-panel">
          <div className="bx-home-panel-top"><div><span className="bx-home-overline">MARKET AT A GLANCE</span><strong>Explore the market</strong></div><Link href="/markets">View all <ArrowUpRight size={13}/></Link></div>
          <MarketWatch />
          <div className="bx-home-feed-note"><i/> External public market feed · Reference only</div>
        </div>
        <div className="bx-home-glow" aria-hidden="true"/>
      </section>

      <section className="bx-home-promo-row">
        <Link href="/rewards" className="bx-promo-card bx-promo-rewards"><span className="bx-promo-icon"><Gift size={19}/></span><div><small>REWARDS HUB</small><strong>Discover rewards and campaigns</strong><span>Explore the rewards centre <ArrowUpRight size={13}/></span></div><Sparkles className="bx-promo-art" size={56}/></Link>
        <Link href="/markets" className="bx-promo-card bx-promo-markets"><span className="bx-promo-icon"><Zap size={19}/></span><div><small>MARKET DISCOVERY</small><strong>Find your next market</strong><span>Browse digital assets <ArrowUpRight size={13}/></span></div><ChartNoAxesCombined className="bx-promo-art" size={56}/></Link>
        <Link href="/assets" className="bx-promo-card bx-promo-assets"><span className="bx-promo-icon"><Wallet size={19}/></span><div><small>ASSET MANAGEMENT</small><strong>Your assets, in one place</strong><span>Open your wallet <ArrowUpRight size={13}/></span></div><Bitcoin className="bx-promo-art" size={56}/></Link>
      </section>

      <section className="bx-home-market-section">
        <div className="bx-home-section-heading"><div><span className="bx-home-overline">MARKET OVERVIEW</span><h2>Markets to watch</h2><p>Explore public price references and daily market activity.</p></div><Link href="/markets">More markets <ArrowUpRight size={15}/></Link></div>
        <div className="bx-home-market-grid">{quickMarkets.map((m)=><Link href="/markets" className="bx-home-market-card" key={m.pair}><span className="bx-home-coin">{m.mark}</span><span className="bx-home-market-name"><strong>{m.pair}</strong><small>{m.name}</small></span><span className="bx-home-market-price">{m.price}<small>Open market <ArrowUpRight size={11}/></small></span></Link>)}</div>
        <div className="bx-home-data-disclaimer">Market information is supplied by external public sources. It is not BinX order-book liquidity or an executable quote.</div>
      </section>

      <section className="bx-home-services">
        <div className="bx-home-section-heading"><div><span className="bx-home-overline">EXPLORE BINX</span><h2>Discover our products</h2><p>Move between market tools, assets and platform services.</p></div></div>
        <div className="bx-home-service-grid">{serviceCards.map((item)=>{const Icon=item.icon;return <Link href={item.href} className="bx-home-service-card" key={item.title}><span className="bx-home-service-icon"><Icon size={20}/></span><small>{item.label}</small><h3>{item.title}</h3><p>{item.desc}</p><span className="bx-home-card-arrow">Explore <ArrowUpRight size={14}/></span></Link>})}</div>
      </section>

      <section className="bx-home-bottom-banner"><div className="bx-home-bottom-icon"><ShieldCheck size={22}/></div><div><span className="bx-home-overline">BUILT FOR TRANSPARENCY</span><h2>Clarity at every step.</h2><p>BinX is in development preview. Live trading, deposits, withdrawals and reward issuance are not enabled. Product availability is shown honestly as integrations are completed.</p></div><Link href="/dashboard">Platform status <ArrowUpRight size={14}/></Link></section>
      <section className="bx-home-help"><div><CircleHelp size={17}/><strong>New to BinX?</strong><span>Explore the platform and learn what is currently available.</span></div><Link href="/markets">Start exploring <ArrowRight size={14}/></Link></section>
    </div>
    <ExchangeFooter/>
  </main>;
}
