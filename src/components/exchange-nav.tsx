"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { SignOutButton } from "@/components/sign-out-button";
import {
  ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, ArrowUpRight,
  Bell, BookOpen, CandlestickChart, CircleHelp, Compass, ChevronDown,
  Gift, GraduationCap, LayoutDashboard, LockKeyhole, Package, Settings,
  ShieldCheck, Sparkles, Users, Wallet, History, UserRound,
  ChartNoAxesCombined, X, Search, Menu, Landmark, Bot, Globe2
} from "lucide-react";

const menus = [
  { label: "Buy Crypto", items: [
    { title: "Buy with KES", detail: "Funding options and supported methods", href: "/assets#deposit", icon: ArrowDownToLine },
    { title: "Markets", detail: "Browse supported digital assets", href: "/markets", icon: Compass },
    { title: "Convert", detail: "Compare available conversion rates", href: "/assets#convert", icon: ArrowLeftRight }
  ]},
  { label: "Markets", items: [
    { title: "Market overview", detail: "Prices, market changes and watchlists", href: "/markets", icon: ChartNoAxesCombined },
    { title: "Spot market", detail: "Browse supported spot pairs", href: "/markets", icon: CandlestickChart },
    { title: "Price alerts", detail: "Price alert tools are being prepared", href: "/markets#alerts", icon: Bell, soon: true }
  ]},
  { label: "Trade", items: [
    { title: "Spot", detail: "Charts, market depth and trading workspace", href: "/trade", icon: CandlestickChart },
    { title: "Demo trading", detail: "Explore the terminal without placing orders", href: "/trade?mode=preview", icon: ChartNoAxesCombined },
    { title: "Trading history", detail: "Review available order and trade records", href: "/trade#orders", icon: History }
  ]},
  { label: "Futures", items: [
    { title: "Futures trading", detail: "Not enabled on BinX yet", href: "/discover#futures", icon: ChartNoAxesCombined, soon: true },
    { title: "Risk education", detail: "Learn about leverage and liquidation", href: "/discover#learn-earn", icon: BookOpen }
  ]},
  { label: "Earn", items: [
    { title: "Rewards hub", detail: "Promotions and reward announcements", href: "/discover#promotions", icon: Gift },
    { title: "Learn & Earn", detail: "Short lessons and learning rewards", href: "/discover#learn-earn", icon: GraduationCap, soon: true },
    { title: "BinX Alpha", detail: "Discover emerging projects", href: "/discover#binx-alpha", icon: Sparkles, soon: true }
  ]},
  { label: "Square", items: [
    { title: "BinX community", detail: "Community features are being prepared", href: "/discover#community", icon: Users, soon: true },
    { title: "Learn crypto", detail: "Guides and crypto vocabulary", href: "/discover#learn-earn", icon: BookOpen }
  ]},
  { label: "Institutional", items: [
    { title: "Institutional services", detail: "Contact the BinX team for information", href: "/discover#support", icon: Landmark },
    { title: "Security overview", detail: "Account security and platform notices", href: "/discover#security", icon: ShieldCheck }
  ]},
  { label: "AI & More", items: [
    { title: "BinX assistant", detail: "Product guidance and learning tools", href: "/discover#assistant", icon: Bot, soon: true },
    { title: "Word of the Day", detail: "A daily crypto learning bite", href: "/discover#word-of-the-day", icon: BookOpen, soon: true },
    { title: "Pay Red Packet", detail: "Digital gifting is coming soon", href: "/discover#red-packet", icon: Package, soon: true }
  ]}
];

const serviceLinks = [
  { title: "Promotions", description: "Campaigns, bonuses and rewards", href: "/discover#promotions", icon: Gift },
  { title: "P2P marketplace", description: "Peer-to-peer services are being prepared", href: "/discover#p2p", icon: Users, soon: true },
  { title: "Learn & Earn", description: "Learn crypto and collect rewards", href: "/discover#learn-earn", icon: GraduationCap, soon: true },
  { title: "BinX Alpha", description: "Explore emerging projects", href: "/discover#binx-alpha", icon: Sparkles, soon: true },
  { title: "Convert", description: "Convert between supported currencies", href: "/assets#convert", icon: ArrowLeftRight },
  { title: "Word of the Day", description: "A daily crypto learning bite", href: "/discover#word-of-the-day", icon: BookOpen, soon: true },
  { title: "Pay Red Packet", description: "Send digital gifts and rewards", href: "/discover#red-packet", icon: Package, soon: true }
];

function NavLink({ href, children, onClick, className = "" }: { href: string; children: React.ReactNode; onClick?: () => void; className?: string }) {
  return <Link href={href} className={className} onClick={onClick}>{children}</Link>;
}

export function ExchangeNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const closeDrawer = () => setDrawerOpen(false);
  useEffect(() => {
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.auth.getUser().then(({data}) => setAccountEmail(data.user?.email ?? null));
      const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,session) => setAccountEmail(session?.user?.email ?? null));
      return () => subscription.unsubscribe();
    } catch { setAccountEmail(null); }
  }, []);

  return <>
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Trading and money movement are not enabled yet</span><Link href="/discover#support">Platform updates <ArrowUpRight size={12}/></Link></div>
    <header className="ex-header" onMouseLeave={() => setActiveMenu(null)}>
      <div className="ex-header-inner">
        <div className="ex-brand-group">
          <button type="button" className="ex-brand-mark ex-sidebar-trigger" aria-label="Open customer sidebar" aria-expanded={drawerOpen} aria-controls="binx-customer-drawer" onClick={() => setDrawerOpen(true)}><span>B</span></button>
          <Link href="/" className="ex-brand-word">bin<span>X</span></Link>
        </div>
        <nav className="ex-primary-nav" aria-label="Primary navigation">
          {menus.map(menu => <div className="ex-menu-wrap" key={menu.label}>
            <button type="button" className={activeMenu === menu.label ? "ex-menu-trigger active" : "ex-menu-trigger"} aria-expanded={activeMenu === menu.label} onClick={() => setActiveMenu(activeMenu === menu.label ? null : menu.label)}>{menu.label}<ChevronDown size={12}/></button>
            {activeMenu === menu.label && <div className="ex-mega-menu">
              <div className="ex-mega-heading"><span>{menu.label}</span><small>Explore BinX services</small></div>
              <div className="ex-mega-grid">{menu.items.map(item => {const Icon=item.icon;return <Link href={item.href} key={item.title} className="ex-mega-item" onClick={()=>setActiveMenu(null)}><span className="ex-mega-icon"><Icon size={17}/></span><span className="ex-mega-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>{item.soon && <em>SOON</em>}</Link>;})}</div>
            </div>}
          </div>)}
        </nav>
        <div className="ex-header-actions">
          <Link href="/markets" className="ex-header-icon" aria-label="Search markets"><Search size={17}/></Link>
          <Link href="/assets#deposit" className="ex-deposit-action"><ArrowDownToLine size={14}/> Deposit</Link>
          <Link href="/discover#support" className="ex-header-icon" aria-label="Help"><CircleHelp size={17}/></Link>
          {accountEmail ? <><Link href="/dashboard" className="ex-login ex-account-link"><UserRound size={16}/> Account</Link><span className="ex-account-email">{accountEmail}</span><SignOutButton /></> : <><Link href="/auth?mode=signin" className="ex-login">Log in</Link><Link href="/auth" className="ex-register">Register</Link></>}
          <button type="button" className="ex-mobile-menu-button" aria-label="Open menu" onClick={()=>setDrawerOpen(true)}><Menu size={20}/></button>
        </div>
      </div>
    </header>

    {drawerOpen && <div className="binx-drawer-layer">
      <button type="button" className="binx-drawer-backdrop" aria-label="Close customer sidebar" onClick={closeDrawer}/>
      <aside className="binx-customer-drawer" id="binx-customer-drawer" aria-label="BinX customer sidebar">
        <div className="binx-drawer-header"><div className="binx-drawer-brand"><span className="binx-drawer-mark">B</span><div><strong>BinX account</strong><small>Your customer workspace</small></div></div><button type="button" className="binx-drawer-close" aria-label="Close sidebar" onClick={closeDrawer}><X size={19}/></button></div>
        <section className="exchange-sidebar-account">
          <div className="exchange-sidebar-user"><span className="exchange-sidebar-avatar"><UserRound size={19}/></span><div><strong>{accountEmail ? "Your profile" : "Customer profile"}</strong><small>{accountEmail ?? "Guest preview · Not signed in"}</small></div></div>
          <Link href={accountEmail ? "/dashboard" : "/auth?mode=signin"} className="exchange-sidebar-signin" onClick={closeDrawer}>{accountEmail ? "Open account dashboard" : "Log in / Create account"} <ArrowUpRight size={12}/></Link>{accountEmail && <div className="exchange-sidebar-signout"><SignOutButton /></div>}
          <div className="exchange-sidebar-verification"><span>Verification status</span><strong><i/> {accountEmail ? "Check your account" : "Sign-in required"}</strong><small>Identity verification details appear in your account workspace.</small>{accountEmail && <Link href="/dashboard#verification" onClick={closeDrawer}>View verification <ArrowUpRight size={12}/></Link>}</div>
        </section>
        <div className="binx-drawer-section"><div className="binx-drawer-section-title"><UserRound/><span>PERSONAL ACCOUNT</span></div><div className="binx-drawer-tiles">
          <NavLink href="/dashboard" onClick={closeDrawer}><UserRound/><strong>Profile & account</strong></NavLink><NavLink href="/dashboard#verification" onClick={closeDrawer}><ShieldCheck/><strong>Identity verification</strong></NavLink><NavLink href="/dashboard#settings" onClick={closeDrawer}><Settings/><strong>Account settings</strong></NavLink>
        </div></div>
        <div className="binx-drawer-section"><div className="binx-drawer-section-title"><CandlestickChart/><span>MARKETS & TRADING</span></div><div className="binx-drawer-tiles">
          <NavLink href="/markets" onClick={closeDrawer}><Compass/><strong>Markets</strong></NavLink><NavLink href="/trade" onClick={closeDrawer}><CandlestickChart/><strong>Spot trading</strong></NavLink><NavLink href="/trade#orders" onClick={closeDrawer}><History/><strong>Open orders</strong></NavLink><NavLink href="/trade#orders" onClick={closeDrawer}><ChartNoAxesCombined/><strong>Order & trade history</strong></NavLink><NavLink href="/markets#favorites" onClick={closeDrawer}><Sparkles/><strong>Favorite pairs</strong></NavLink><NavLink href="/markets#alerts" onClick={closeDrawer}><Bell/><strong>Price alerts</strong></NavLink>
        </div></div>
        <div className="binx-drawer-section"><div className="binx-drawer-section-title"><Wallet/><span>ASSETS & FINANCE</span></div><div className="binx-drawer-tiles">
          <NavLink href="/assets" onClick={closeDrawer}><Wallet/><strong>Assets overview</strong></NavLink><NavLink href="/assets#deposit" onClick={closeDrawer}><ArrowDownToLine/><strong>Deposit</strong></NavLink><NavLink href="/assets#withdraw" onClick={closeDrawer}><ArrowUpFromLine/><strong>Withdraw</strong></NavLink><NavLink href="/assets#convert" onClick={closeDrawer}><ArrowLeftRight/><strong>Convert</strong></NavLink><NavLink href="/assets#history" onClick={closeDrawer}><History/><strong>Transaction history</strong></NavLink>
        </div></div>
        <div className="binx-drawer-section"><div className="binx-drawer-section-title"><Gift/><span>PROMOTIONS & REWARDS</span></div><div className="binx-drawer-tiles">
          {serviceLinks.map(item => { const Icon = item.icon; return <NavLink href={item.href} key={item.title} onClick={closeDrawer}><Icon/><strong>{item.title}</strong>{item.soon && <em>SOON</em>}</NavLink>; })}
        </div></div>
        <div className="binx-drawer-section"><div className="binx-drawer-section-title"><ShieldCheck/><span>SECURITY & CUSTOMER CARE</span></div><div className="binx-drawer-tiles">
          <NavLink href="/dashboard#security" onClick={closeDrawer}><LockKeyhole/><strong>Security centre</strong></NavLink><NavLink href="/discover#support" onClick={closeDrawer}><CircleHelp/><strong>Help & support</strong></NavLink>
        </div></div>
        <div className="binx-drawer-footer">BinX preview · Availability is shown honestly</div>
      </aside>
    </div>}
    <div className="ex-mobile-nav"><Link href="/markets"><Compass size={16}/>Markets</Link><Link href="/trade"><CandlestickChart size={16}/>Trade</Link><Link href="/assets"><Wallet size={16}/>Assets</Link><Link href="/dashboard"><UserRound size={16}/>Account</Link><Link href="/discover"><LayoutDashboard size={16}/>More</Link></div>
  </>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner"><div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div><div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot trading</Link><Link href="/assets">Wallet</Link><Link href="/auth">Account</Link><Link href="/discover#support">Support</Link><Link href="/discover#promotions">Promotions</Link></div><div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Not an offer to trade or hold digital assets</span></div></div></footer>;
}
