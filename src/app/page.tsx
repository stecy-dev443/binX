import Link from "next/link";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpRight, CandlestickChart, ShieldCheck, Wallet } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { MarketBoard } from "@/components/market-board";

const actions = [
  { title: "Deposit", detail: "Fund your wallet", href: "/assets#deposit", icon: ArrowDownToLine },
  { title: "Spot trading", detail: "Open the trading terminal", href: "/trade", icon: CandlestickChart },
  { title: "Assets", detail: "View your balances", href: "/assets", icon: Wallet },
  { title: "Convert", detail: "Compare currency rates", href: "/assets#convert", icon: ArrowLeftRight }
];

export default function Home() {
  return (
    <main className="exchange-page bx-home">
      <ExchangeNav />
      <div className="exchange-container">
        <div className="page-breadcrumb">BinX <span>/</span> Exchange</div>
        <section className="bx-home-hero">
          <div className="bx-home-copy">
            <span className="ex-eyebrow">BINX EXCHANGE</span>
            <h1>Explore the market.<br /><span>Move with clarity.</span></h1>
            <p>Markets, spot workspace and wallet tools in one place.</p>
            <div className="bx-home-actions">
              <Link href="/markets" className="bx-home-primary">Explore markets <ArrowUpRight size={16}/></Link>
              <Link href="/trade" className="bx-home-secondary">Open spot <ArrowUpRight size={16}/></Link>
            </div>
          </div>
          <div className="bx-home-status">
            <div><span>Market prices</span><strong><i className="bx-status-live"/> Live reference feed</strong></div>
            <div><span>Wallet</span><strong>Account-linked balances</strong></div>
            <div><span>Spot execution</span><strong className="bx-status-paused">Not enabled</strong></div>
          </div>
        </section>

        <section className="bx-home-markets">
          <div className="section-title-row">
            <div><div className="ex-eyebrow">MARKET OVERVIEW</div><h2>Markets</h2></div>
            <Link href="/markets" className="trade-link">View all markets <ArrowUpRight size={14}/></Link>
          </div>
          <MarketBoard />
        </section>

        <section className="bx-home-actions-section">
          <div className="section-title-row"><div><div className="ex-eyebrow">YOUR WORKSPACE</div><h2>Quick access</h2></div></div>
          <div className="bx-home-action-grid">
            {actions.map(item => { const Icon = item.icon; return <Link href={item.href} className="bx-home-action" key={item.title}><span><Icon size={19}/></span><div><strong>{item.title}</strong><small>{item.detail}</small></div><ArrowUpRight size={15}/></Link>; })}
          </div>
        </section>

        <section className="bx-home-security">
          <ShieldCheck size={19}/>
          <div><strong>Account security comes first</strong><span>Wallet balances are ledger-based. Deposits and withdrawals are shown only after provider verification.</span></div>
          <Link href="/dashboard">My account <ArrowUpRight size={14}/></Link>
        </section>
      </div>
      <ExchangeFooter />
    </main>
  );
}
