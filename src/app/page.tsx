import Link from "next/link";
import {
  ArrowDownToLine, ArrowLeftRight, ArrowUpRight, CandlestickChart,
  ShieldCheck, Wallet, Activity, Globe2, LockKeyhole
} from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { MarketBoard } from "@/components/market-board";

const actions = [
  { title: "Deposit", detail: "Fund your wallet", href: "/assets#deposit", icon: ArrowDownToLine },
  { title: "Spot trading", detail: "Open the trading terminal", href: "/trade", icon: CandlestickChart },
  { title: "Assets", detail: "View your balances", href: "/assets", icon: Wallet },
  { title: "Convert", detail: "Convert supported currencies", href: "/assets#exchange", icon: ArrowLeftRight }
];

export default function Home() {
  return (
    <main className="exchange-page bx-home">
      <ExchangeNav />
      <div className="exchange-container">
        <div className="page-breadcrumb">BinX <span>/</span> Exchange</div>

        <section className="bx-home-hero">
          <div className="bx-home-copy">
            <span className="ex-eyebrow"><i className="bx-status-live" /> BINX DIGITAL ASSET EXCHANGE</span>
            <h1>Markets move.<br /><span>Stay in control.</span></h1>
            <p>Follow live public-market references, explore spot pairs and manage your wallet from one focused exchange workspace.</p>
            <div className="bx-home-actions">
              <Link href="/markets" className="bx-home-primary">Explore markets <ArrowUpRight size={16}/></Link>
              <Link href="/trade" className="bx-home-secondary">Open spot terminal <CandlestickChart size={15}/></Link>
            </div>
          </div>
          <div className="bx-home-status" aria-label="Platform status">
            <div><span><Activity size={13}/> Market data</span><strong><i className="bx-status-live"/> Live public reference feed</strong></div>
            <div><span><Wallet size={13}/> Customer wallet</span><strong><i className="bx-status-live"/> Ledger-based balances</strong></div>
            <div><span><LockKeyhole size={13}/> Spot execution</span><strong className="bx-status-paused">Not enabled yet</strong></div>
          </div>
        </section>

        <section className="bx-home-markets" aria-labelledby="market-overview-title">
          <div className="section-title-row">
            <div><div className="ex-eyebrow">MARKET OVERVIEW</div><h2 id="market-overview-title">Spot markets</h2><p>Track prices, 24-hour movement and current ask references across popular assets.</p></div>
            <Link href="/markets" className="trade-link">View all markets <ArrowUpRight size={14}/></Link>
          </div>
          <MarketBoard />
        </section>

        <section className="bx-home-actions-section" aria-labelledby="workspace-title">
          <div className="section-title-row">
            <div><div className="ex-eyebrow">YOUR WORKSPACE</div><h2 id="workspace-title">Quick access</h2></div>
            <span className="heading-note">Account tools in one place</span>
          </div>
          <div className="bx-home-action-grid">
            {actions.map(item => {
              const Icon = item.icon;
              return <Link href={item.href} className="bx-home-action" key={item.title}><span><Icon size={19}/></span><div><strong>{item.title}</strong><small>{item.detail}</small></div><ArrowUpRight size={15}/></Link>;
            })}
          </div>
        </section>

        <section className="bx-home-security">
          <ShieldCheck size={20}/>
          <div><strong>Security and transparency come first</strong><span>Wallet balances are sourced from authenticated ledger records. Market prices are public references, not BinX order-book liquidity or guaranteed execution prices.</span></div>
          <Link href="/dashboard">My account <ArrowUpRight size={14}/></Link>
        </section>

        <section className="bx-home-trust-row">
          <span><Globe2 size={15}/> Multi-currency wallet tools</span>
          <span><ShieldCheck size={15}/> Account-level access controls</span>
          <span><Activity size={15}/> Market feed status shown in-product</span>
        </section>
      </div>
      <ExchangeFooter />
    </main>
  );
}
