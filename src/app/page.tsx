import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ArrowUpRightFromSquare, BarChart3, ChevronRight, CircleHelp, Globe2, LockKeyhole, ShieldCheck, Wallet, Zap } from "lucide-react";
import { MarketWatch } from "@/components/market-watch";
import { CurrencyConverter } from "@/components/currency-converter";

const products = [
  { icon: Wallet, title: "Multi-currency wallet", text: "Keep supported currencies organised in one secure workspace.", tag: "WALLET" },
  { icon: ArrowLeftRight, title: "Transparent conversion", text: "Understand the reference rate, source and timestamp before moving value.", tag: "CONVERT" },
  { icon: ShieldCheck, title: "Protected withdrawals", text: "Requests follow balance reservation, review and verified payout controls.", tag: "SECURITY" }
];

const steps = [
  { number: "01", title: "Create your account", text: "Set up your BinX identity with secure account access." },
  { number: "02", title: "Explore your workspace", text: "View your supported currency accounts and account activity." },
  { number: "03", title: "Move with clarity", text: "Review available services, rates and controls before taking action." }
];

export default function Home() {
  return (
    <main className="bx-home">
      <div className="bx-announcement"><span className="bx-live-dot" /> DEVELOPMENT PREVIEW <span className="bx-announcement-divider">·</span> Financial operations remain safely restricted <a href="#safety">Learn more <ArrowUpRight size={12}/></a></div>
      <header className="bx-header">
        <div className="bx-header-inner">
          <Link className="bx-brand" href="/" aria-label="BinX home"><span className="bx-brand-mark">B</span><span>bin<span>X</span></span></Link>
          <nav className="bx-nav" aria-label="Main navigation">
            <a href="#markets">Markets</a><a href="#convert">Convert</a><a href="#products">Products</a><a href="#security">Security</a>
          </nav>
          <div className="bx-header-actions"><Link className="bx-signin" href="/auth">Log in</Link><Link className="bx-primary-btn" href="/auth">Create account <ArrowUpRight size={15}/></Link></div>
        </div>
      </header>

      <section className="bx-hero bx-container">
        <div className="bx-hero-copy">
          <div className="bx-kicker"><span className="bx-kicker-line"/> THE NEXT WAY TO MOVE VALUE</div>
          <h1>Everything moves.<br/><span>Move with clarity.</span></h1>
          <p className="bx-hero-description">A modern financial workspace for digital assets and multiple currencies. Explore markets, understand your money and stay in control at every step.</p>
          <div className="bx-hero-actions"><Link className="bx-primary-btn bx-primary-btn-large" href="/auth">Get started <ArrowUpRight size={17}/></Link><a className="bx-secondary-btn" href="#markets">Explore markets <ChevronRight size={16}/></a></div>
          <div className="bx-trust-row"><span><ShieldCheck size={15}/> Ledger-first architecture</span><i/><span><LockKeyhole size={14}/> Security-led design</span></div>
        </div>
        <div className="bx-hero-visual">
          <div className="bx-visual-glow"/>
          <div className="bx-visual-top"><span>BINX / MARKET OVERVIEW</span><span className="bx-visual-live"><span className="bx-live-dot"/> PUBLIC DATA</span></div>
          <MarketWatch />
          <div className="bx-visual-bottom"><span>Market information only</span><span>Data refreshes automatically</span></div>
        </div>
      </section>

      <section className="bx-market-strip" id="markets">
        <div className="bx-container bx-market-strip-inner"><div><span className="bx-section-label">MARKET ACCESS</span><h2>See the market.<br/><span>Know what you're seeing.</span></h2></div><p>Explore public crypto market information with clear source labels. Market data is informational only — not an executable quote or an order book.</p></div>
      </section>

      <section className="bx-container bx-section" id="convert">
        <div className="bx-section-heading"><div><span className="bx-section-label">CURRENCY REFERENCE</span><h2>Clarity before conversion.</h2><p>Check indicative currency equivalents with the rate source and update time in view.</p></div><div className="bx-heading-note"><Globe2 size={16}/> Multi-currency by design</div></div>
        <div className="bx-converter-wrap"><CurrencyConverter /></div>
      </section>

      <section className="bx-products-section" id="products">
        <div className="bx-container bx-section">
          <div className="bx-section-heading"><div><span className="bx-section-label">THE BINX TOOLKIT</span><h2>One workspace. More control.</h2><p>Purpose-built foundations for managing digital assets and multiple currencies.</p></div><span className="bx-heading-note"><Zap size={16}/> Built for the long term</span></div>
          <div className="bx-product-grid">{products.map((product) => { const Icon = product.icon; return <article className="bx-product-card" key={product.title}><div className="bx-product-top"><span className="bx-product-icon"><Icon size={21}/></span><span className="bx-product-tag">{product.tag}</span></div><h3>{product.title}</h3><p>{product.text}</p><a href="#safety">Explore capability <ArrowUpRight size={14}/></a></article>; })}</div>
        </div>
      </section>

      <section className="bx-container bx-section bx-how-section">
        <div className="bx-section-heading"><div><span className="bx-section-label">A BETTER WAY TO BEGIN</span><h2>Simple by design.<br/><span>Careful by default.</span></h2></div><p>Financial tools should make the important details easier to understand — not hide them behind complexity.</p></div>
        <div className="bx-steps">{steps.map(step=><article className="bx-step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
      </section>

      <section className="bx-container bx-section" id="security">
        <div className="bx-security-panel" id="safety"><div className="bx-security-icon"><ShieldCheck size={25}/></div><div><span className="bx-section-label">SAFETY IS NOT OPTIONAL</span><h2>Trust is built into the foundation.</h2><p>BinX uses ledger-first accounting and server-side financial controls. This preview is not accepting customer deposits, withdrawals or live trades. Do not send funds to this environment.</p></div><div className="bx-security-status"><span className="bx-live-dot"/> DEVELOPMENT MODE</div></div>
      </section>

      <footer className="bx-footer"><div className="bx-container"><div className="bx-footer-main"><Link className="bx-brand" href="/"><span className="bx-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Move with clarity.</p><div className="bx-footer-links"><a href="#markets">Markets</a><a href="#convert">Convert</a><a href="#products">Products</a><Link href="/auth">Account</Link></div></div><div className="bx-footer-bottom"><span>© {new Date().getFullYear()} BinX. All rights reserved.</span><span>Development preview · Not a financial service offer</span></div></div></footer>
    </main>
  );
}
