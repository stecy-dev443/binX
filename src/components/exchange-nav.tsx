"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CandlestickChart, ChevronDown, Compass, LayoutDashboard, Wallet } from "lucide-react";

const moreLinks = [
  { title: "Promotions", description: "Campaigns and rewards", href: "/discover#promotions" },
  { title: "P2P marketplace", description: "Peer-to-peer trading · Coming soon", href: "/discover#p2p" },
  { title: "Learn & Earn", description: "Guides and learning rewards · Coming soon", href: "/discover#learn-earn" },
  { title: "BinX Alpha", description: "Discover new projects · Coming soon", href: "/discover#binx-alpha" },
  { title: "Convert", description: "Currency tools and reference rates", href: "/assets#convert" },
  { title: "Word of the Day", description: "Build your crypto knowledge · Coming soon", href: "/discover#word-of-day" },
  { title: "Pay Red Packet", description: "Digital gifting · Coming soon", href: "/discover#red-packet" }
];

export function ExchangeNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = () => setMoreOpen(false);
  return <>
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Trading and money movement remain disabled in this environment</span><Link href="/dashboard">Account status <ArrowUpRight size={12}/></Link></div>
    <header className="ex-header"><div className="ex-header-inner"><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><nav className="ex-primary-nav" aria-label="Primary navigation"><Link href="/markets"><Compass size={15}/> Markets</Link><Link href="/trade"><CandlestickChart size={15}/> Trade</Link><Link href="/assets"><Wallet size={15}/> Assets</Link><Link href="/discover">Products</Link><Link href="/discover">Learn</Link><div className="ex-more-wrap"><button type="button" className="ex-more-trigger" aria-expanded={moreOpen} aria-controls="ex-more-menu" onClick={() => setMoreOpen(value => !value)}>More <ChevronDown size={13}/></button>{moreOpen && <div className="ex-more-menu" id="ex-more-menu">{moreLinks.map(item => <Link href={item.href} key={item.title} onClick={closeMore}><strong>{item.title}</strong><small>{item.description}</small></Link>)}</div>}</div></nav><div className="ex-header-actions"><Link href="/auth" className="ex-login">Log in</Link><Link href="/auth" className="ex-register">Register</Link><Link href="/dashboard" className="ex-icon-link" aria-label="Wallet"><Wallet size={18}/></Link></div></div></header>

    <aside className="binx-global-sidebar" aria-label="Customer account sidebar"><section className="exchange-sidebar-account"><div className="exchange-sidebar-user"><span className="exchange-sidebar-avatar">B</span><div><strong>Customer account</strong><small>Guest preview</small></div></div><Link href="/auth" className="exchange-sidebar-signin">Sign in to your account <ArrowUpRight size={12}/></Link><div className="exchange-sidebar-verification"><span>Verification status</span><strong><i/> Sign-in required</strong><small>Your identity and verification details appear after sign-in.</small></div></section><nav className="exchange-sidebar-nav"><span>WORKSPACE</span><Link href="/">Overview</Link><Link href="/dashboard">My account</Link><Link href="/markets">Markets</Link><Link href="/trade">Spot trading</Link><Link href="/assets">Assets & wallet</Link><Link href="/assets#convert">Convert</Link><span>DISCOVER</span><Link href="/discover#promotions">Promotions</Link><Link href="/discover#p2p">P2P marketplace</Link><Link href="/discover#learn-earn">Learn & Earn</Link><Link href="/discover">More services</Link></nav><section className="exchange-sidebar-help"><strong>Account protection</strong><small>Account controls and verification status appear after sign-in.</small><Link href="/auth">Manage account <ArrowUpRight size={12}/></Link></section></aside>
    <div className="ex-mobile-nav"><Link href="/markets"><Compass size={16}/>Markets</Link><Link href="/trade"><CandlestickChart size={16}/>Trade</Link><Link href="/assets"><Wallet size={16}/>Assets</Link><Link href="/discover"><LayoutDashboard size={16}/>Discover</Link><button type="button" aria-expanded={moreOpen} aria-controls="ex-mobile-more" onClick={() => setMoreOpen(value => !value)}><ChevronDown size={16}/>More</button></div>
    {moreOpen && <div className="ex-mobile-more" id="ex-mobile-more">{moreLinks.map(item => <Link href={item.href} key={item.title} onClick={closeMore}><strong>{item.title}</strong><small>{item.description}</small></Link>)}</div>}
  </>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner"><div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div><div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot trading</Link><Link href="/assets">Wallet</Link><Link href="/auth">Account</Link><Link href="/discover">Security</Link><Link href="/discover">Promotions</Link></div><div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Not an offer to trade or hold digital assets</span></div></div></footer>;
}
