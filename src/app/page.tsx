import Link from "next/link";
import { MarketWatch } from "@/components/market-watch";
import { CurrencyConverter } from "@/components/currency-converter";

const features = [
  { icon: "◈", title: "Multi-currency wallet", text: "A clear view of supported currency accounts, with every balance tracked independently." },
  { icon: "⇄", title: "Transparent conversion", text: "See the rate source, quote time, fees and final amount before confirming a conversion." },
  { icon: "⌁", title: "Controlled withdrawals", text: "Withdrawal requests follow a review, reservation and verified-payout workflow." }
];

export default function Home() {
  return (
    <main>
      <header className="topbar"><div className="shell" style={{display:"flex",alignItems:"center",width:"100%"}}>
        <a className="brand" href="#"><span className="brand-mark">B</span>binX</a>
        <nav className="nav"><a href="#markets">Markets</a><a href="#convert">Convert</a><a href="#features">Products</a><a href="#security">Security</a></nav>
        <div className="actions"><Link className="btn btn-ghost" href="/auth">Sign in</Link><Link className="btn btn-primary" href="/auth">Get started</Link></div>
      </div></header>
      <section className="shell hero">
        <div>
          <div className="eyebrow">A clearer way to move value</div>
          <h1>Trade beyond <span>limits.</span></h1>
          <p className="hero-copy">One place for digital assets and multiple currencies. Built around transparent pricing, accountable operations and financial controls that put trust first.</p>
          <div className="hero-actions"><Link className="btn btn-primary" href="/auth">Create your account <span aria-hidden="true"> ↗</span></Link><a className="btn btn-ghost" href="#security">How we protect you</a></div>
          <p className="trust">Built with a ledger-first architecture · Security before speed</p>
        </div>
        <MarketWatch />
      </section>
      <section className="shell section" id="convert">
        <div className="section-head"><div><div className="eyebrow">Currency reference</div><h2>Know the rate before you move.</h2></div><span className="muted" style={{fontSize:12}}>Daily reference feed · Not an executable quote</span></div>
        <CurrencyConverter />
      </section>
      <section className="shell section" id="features">
        <div className="section-head"><div><div className="eyebrow">The BinX platform</div><h2>Built for clarity. Engineered for trust.</h2></div><span className="muted" style={{fontSize:12}}>A foundation for responsible finance</span></div>
        <div className="feature-grid">{features.map((f) => <article className="feature" key={f.title}><div className="feature-icon">{f.icon}</div><h3>{f.title}</h3><p>{f.text}</p></article>)}</div>
      </section>
      <section className="shell section" id="security">
        <div className="notice"><strong>Development preview:</strong> BinX is not currently accepting deposits, withdrawals or live trades. Crypto prices are public market data; currency rates are daily reference data. Never send funds to this preview.</div>
      </section>
      <section className="shell section" id="status"><div className="eyebrow">Early development</div><h2>The foundation is being built.</h2><p className="hero-copy">Account access, safeguarded wallet accounting, payment integrations and trading controls will be enabled only after their required testing and approvals.</p></section>
      <footer className="shell footer"><span>© {new Date().getFullYear()} BinX. Trade Beyond Limits.</span><span>Development preview · Not a financial service offer</span></footer>
    </main>
  );
}