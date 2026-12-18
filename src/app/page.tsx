import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, ChartNoAxesCombined, Gift, Sparkles, CandlestickChart, WalletCards, Layers, ArrowLeftRight,
  ShieldCheck, GraduationCap, Rocket, Flame
} from "lucide-react";
import { ExchangeFooter } from "@/components/exchange-nav";
import { MarketPulse } from "@/components/market-pulse";

const discoveryCards = [
  { icon: ChartNoAxesCombined, eyebrow: "EXPLORE", title: "Markets", desc: "See what's moving across the crypto market.", href: "/markets", action: "Explore markets" },
  { icon: Flame, eyebrow: "TAKE A POSITION", title: "Spot trading", desc: "Open the trading workspace and explore available pairs.", href: "/trade", action: "Open trade" },
  { icon: Gift, eyebrow: "GET MORE FROM BINX", title: "Rewards Hub", desc: "Keep an eye out for upcoming campaigns and reward updates.", href: "/rewards", action: "Visit rewards" },
  { icon: GraduationCap, eyebrow: "LEARN", title: "Learn crypto", desc: "Guides and learning resources are being prepared.", href: "/markets", action: "Explore markets", preview: true }
];

export default function Home() {
  return <main className="exchange-home bx-home-v2 bx-app-home bx-welcome-home">
    
    <div className="bx-home-wrap">
      <section className="bx-welcome-hero">
        <div className="bx-welcome-copy">
          <span className="bx-home-overline"><span className="bx-welcome-live-dot"/> WELCOME TO BINX</span>
          <h1>Your next move<br/><em>starts here.</em></h1>
          <p>Discover the market, explore digital assets and find your place in a more connected crypto experience.</p>
          <div className="bx-welcome-actions">
            <Link href="/markets" className="bx-welcome-primary">Explore markets <ArrowRight size={16}/></Link>
            <Link href="/auth" className="bx-welcome-secondary">Create your account <ArrowUpRight size={15}/></Link>
          </div>
          <div className="bx-welcome-trust"><ShieldCheck size={14}/> Clear product status. No invented balances or market activity.</div>
        </div>
        <div className="bx-welcome-art" aria-hidden="true">
          <div className="bx-welcome-orbit bx-orbit-one"/><div className="bx-welcome-orbit bx-orbit-two"/>
          <div className="bx-welcome-coin bx-coin-main">B<span>X</span></div>
          <div className="bx-welcome-float bx-float-top"><span>MARKET DISCOVERY</span><strong>Find your next focus</strong></div>
          <div className="bx-welcome-float bx-float-bottom"><Sparkles size={15}/><span>Built around your journey</span></div>
        </div>
      </section>

      <section className="bx-welcome-shortcuts" aria-label="Quick access">
        <div className="bx-welcome-shortcuts-head"><span className="bx-home-overline">QUICK ACCESS</span><span>Jump straight into BinX</span></div>
        <div className="bx-welcome-shortcuts-grid">
          <Link href="/markets"><span><ChartNoAxesCombined size={19}/></span><strong>Markets</strong><small>Explore assets</small></Link>
          <Link href="/trade"><span><CandlestickChart size={19}/></span><strong>Spot</strong><small>Trading workspace</small></Link>
          <Link href="/futures"><span><Layers size={19}/></span><strong>Futures</strong><small>Perpetual preview</small></Link>
          <Link href="/assets"><span><WalletCards size={19}/></span><strong>Wallet</strong><small>Assets overview</small></Link>
          <Link href="/convert"><span><ArrowLeftRight size={19}/></span><strong>Convert</strong><small>Conversion preview</small></Link>
          <Link href="/rewards"><span><Gift size={19}/></span><strong>Rewards</strong><small>Campaign hub</small></Link>
        </div>
      </section>

      <section className="bx-home-promo-row bx-home-promo-featured bx-welcome-promo">
        <Link href="/rewards" className="bx-welcome-promo-card">
          <span className="bx-welcome-promo-icon"><Gift size={23}/></span>
          <div className="bx-welcome-promo-copy"><span className="bx-home-overline">COMING UP AT BINX</span><h2>Something rewarding is on the way.</h2><p>Our Rewards Hub is getting ready. Check back for campaign announcements and eligibility details.</p><span className="bx-welcome-promo-link">Explore Rewards Hub <ArrowUpRight size={14}/></span></div>
          <div className="bx-welcome-promo-art"><span/><span/><span/><Sparkles size={28}/></div>
          <span className="bx-welcome-soon">COMING SOON</span>
        </Link>
      </section>

      <section className="bx-welcome-discover">
        <div className="bx-welcome-section-head"><div><span className="bx-home-overline">YOUR BINX STARTING POINT</span><h2>What would you like to explore?</h2><p>Jump into the part of BinX that interests you.</p></div><Link href="/markets">Explore all <ArrowUpRight size={14}/></Link></div>
        <div className="bx-welcome-discovery-grid">
          {discoveryCards.map((item) => { const Icon = item.icon; return <Link href={item.href} className="bx-welcome-discovery-card" key={item.title}>
            <span className="bx-welcome-card-icon"><Icon size={20}/></span><span className="bx-welcome-card-eyebrow">{item.eyebrow}{item.preview && <i>PREVIEW</i>}</span><h3>{item.title}</h3><p>{item.desc}</p><span className="bx-welcome-card-action">{item.action} <ArrowUpRight size={14}/></span>
          </Link>; })}
        </div>
      </section>

      <section className="bx-home-market-section bx-welcome-markets">
        <div className="bx-welcome-section-head"><div><span className="bx-home-overline">A LOOK AT THE MARKET</span><h2>What&apos;s moving today?</h2><p>Explore selected crypto market references and follow the assets you care about.</p></div><Link href="/markets">View all markets <ArrowUpRight size={14}/></Link></div>
        <div className="bx-home-section-heading"><span>FEATURED ASSETS</span><span>LAST PRICE / 24H CHANGE</span></div>
        <MarketPulse/>
        <div className="bx-home-data-disclaimer">External public market references · Not BinX customer liquidity or executable quotes.</div>
      </section>

      <section className="bx-welcome-bottom">
        <div className="bx-welcome-bottom-icon"><Rocket size={21}/></div>
        <div><span className="bx-home-overline">THE BINX JOURNEY</span><h2>We&apos;re building what&apos;s next.</h2><p>BinX is currently in development preview. We&apos;ll clearly announce products and campaigns as they become available. Trading, deposits, withdrawals and reward issuance are not yet enabled.</p></div>
        <Link href="/dashboard">Platform status <ArrowUpRight size={14}/></Link>
      </section>
    </div>
    <ExchangeFooter/>
  </main>;
}
