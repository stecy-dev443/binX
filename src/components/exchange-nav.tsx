"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CandlestickChart, ChevronDown, Compass, LayoutDashboard, Wallet } from "lucide-react";

const moreLinks = [
  { title: "Promotions", description: "Campaigns and rewards", href: "/#promotions" },
  { title: "P2P marketplace", description: "Peer-to-peer trading · Coming soon", href: "/#more-products" },
  { title: "Learn & Earn", description: "Guides and learning rewards · Coming soon", href: "/#more-products" },
  { title: "BinX Alpha", description: "Discover new projects · Coming soon", href: "/#more-products" },
  { title: "Convert", description: "Currency tools and reference rates", href: "/assets" },
  { title: "Word of the Day", description: "Build your crypto knowledge · Coming soon", href: "/#more-products" },
  { title: "Pay Red Packet", description: "Digital gifting · Coming soon", href: "/#more-products" }
];

export function ExchangeNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = () => setMoreOpen(false);
  return <>
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Trading and money movement remain disabled in this environment</span><Link href="/dashboard">Account status <ArrowUpRight size={12}/></Link></div>
    <header className="ex-header"><div className="ex-header-inner"><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><nav className="ex-primary-nav" aria-label="Primary navigation"><Link href="/markets"><Compass size={15}/> Markets</Link><Link href="/trade"><CandlestickChart size={15}/> Trade</Link><Link href="/assets"><Wallet size={15}/> Assets</Link><Link href="/markets">Products</Link><Link href="/markets">Learn</Link><div className="ex-more-wrap"><button type="button" className="ex-more-trigger" aria-expanded={moreOpen} aria-controls="ex-more-menu" onClick={() => setMoreOpen(value => !value)}>More <ChevronDown size={13}/></button>{moreOpen && <div className="ex-more-menu" id="ex-more-menu">{moreLinks.map(item => <Link href={item.href} key={item.title} onClick={closeMore}><strong>{item.title}</strong><small>{item.description}</small></Link>)}</div>}</div></nav><div className="ex-header-actions"><Link href="/auth" className="ex-login">Log in</Link><Link href="/auth" className="ex-register">Register</Link><Link href="/dashboard" className="ex-icon-link" aria-label="Wallet"><Wallet size={18}/></Link></div></div></header>
    <div className="ex-mobile-nav"><Link href="/markets"><Compass size={16}/>Markets</Link><Link href="/trade"><CandlestickChart size={16}/>Trade</Link><Link href="/assets"><Wallet size={16}/>Assets</Link><Link href="/markets"><LayoutDashboard size={16}/>Discover</Link><button type="button" aria-expanded={moreOpen} aria-controls="ex-mobile-more" onClick={() => setMoreOpen(value => !value)}><ChevronDown size={16}/>More</button></div>
    {moreOpen && <div className="ex-mobile-more" id="ex-mobile-more">{moreLinks.map(item => <Link href={item.title === "Promotions" ? "/markets" : item.title === "Convert" ? "/assets" : "/markets"} key={item.title} onClick={closeMore}><strong>{item.title}</strong><small>{item.description}</small></Link>)}</div>}
  </>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner"><div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div><div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot trading</Link><Link href="/assets">Wallet</Link><Link href="/auth">Account</Link><Link href="/#security">Security</Link><Link href="/#promotions">Promotions</Link></div><div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Not an offer to trade or hold digital assets</span></div></div></footer>;
}
