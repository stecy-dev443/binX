import Link from "next/link";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { ArrowUpRight, BookOpen, Gift, GraduationCap, Sparkles, Wallet, Users, CalendarDays } from "lucide-react";

export const metadata = {
  title: "Discover | BinX",
  description: "Explore BinX products, learning resources and upcoming promotions."
};

const services = [
  { icon: Users, id: "p2p", title: "P2P marketplace", text: "Explore the planned peer-to-peer marketplace layout. Offers, escrow, payment confirmation and dispute handling are preview-only until the required safeguards and payment integrations are connected.", status: "PREVIEW" },
  { icon: GraduationCap, id: "learn-earn", title: "Learn & Earn", text: "Short lessons and practical learning rewards to build digital-asset knowledge.", status: "COMING SOON" },
  { icon: Sparkles, id: "binx-alpha", title: "BinX Alpha", text: "A research-led space to discover emerging digital-asset projects.", status: "COMING SOON" },
  { icon: BookOpen, id: "word-of-day", title: "Word of the Day", text: "One useful crypto and finance concept, explained clearly each day.", status: "COMING SOON" },
  { icon: Gift, id: "red-packet", title: "Pay Red Packet", text: "Digital gifting and shared rewards, with clear recipient and transfer controls.", status: "COMING SOON" },
  { icon: Wallet, id: "convert", title: "Convert", text: "Check indicative currency rates and manage supported wallet currencies.", status: "AVAILABLE" }
];

export default function DiscoverPage() {
  return (
    <main className="exchange-page">
      <ExchangeNav />
      <div className="exchange-container">
        <div className="page-breadcrumb">BinX <span>/</span> Discover</div>
        <section className="page-intro">
          <div><div className="ex-eyebrow">THE BINX ECOSYSTEM</div><h1>Discover</h1><p>Explore services, learning and rewards as they become available on BinX.</p></div>
          <span className="pill-disabled">DEVELOPMENT PREVIEW</span>
        </section>
        <section className="discover-promo-panel" id="promotions">
          <div><span className="ex-eyebrow">BINX PROMOTIONS</span><h2>Rewards, without the noise.</h2><p>Official campaigns will be published here when they are active. We will never display fictional rewards, expired offers or unverified promotions.</p></div>
          <div className="discover-promo-status"><CalendarDays size={20}/><strong>No active campaigns</strong><small>Check back when promotions launch.</small></div>
        </section>
        <div className="section-title-row"><div><h2>Explore services</h2><p>Each service is labelled with its current availability.</p></div></div>
        <div className="discover-service-grid">
          {services.map(item => { const Icon = item.icon; return <article className="discover-service-card" id={item.id} key={item.title}>
            <div className="discover-service-top"><span className="discover-service-icon"><Icon size={19}/></span><span className={item.status === "AVAILABLE" ? "discover-available" : "exchange-coming"}>{item.status}</span></div>
            <h3>{item.title}</h3><p>{item.text}</p>
            {item.title === "Convert" && <Link href="/assets#convert" className="exchange-more-open">Open currency tools <ArrowUpRight size={13}/></Link>}
          </article>; })}
        </div>
        <section className="discover-bottom-actions"><div><strong>Ready to explore the exchange?</strong><small>Browse public market data or manage your wallet.</small></div><div><Link href="/markets" className="outline-action">Markets <ArrowUpRight size={14}/></Link><Link href="/assets" className="primary-action">Open assets <ArrowUpRight size={14}/></Link></div></section>
      </div>
      <ExchangeFooter />
    </main>
  );
}
