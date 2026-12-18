"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { SignOutButton } from "@/components/sign-out-button";
import {
  ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, ArrowUpRight,
  Bell, BookOpen, CandlestickChart, CircleHelp, Compass,
  Gift, GraduationCap, LayoutDashboard, LockKeyhole, Package, Settings,
  ShieldCheck, Sparkles, Users, Wallet, History, UserRound,
  ChartNoAxesCombined, X
} from "lucide-react";

const serviceLinks = [
  { title: "Promotions", description: "Campaigns, bonuses and rewards", href: "/discover#promotions", icon: Gift },
  { title: "P2P marketplace", description: "Buy and sell directly with people", href: "/discover#p2p", icon: Users },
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
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Trading and money movement remain disabled in this environment</span><Link href="/dashboard">Account status <ArrowUpRight size={12}/></Link></div>
    <header className="ex-header"><div className="ex-header-inner">
      <div className="ex-brand-group">
        <button type="button" className="ex-brand-mark ex-sidebar-trigger" aria-label="Open customer sidebar" aria-expanded={drawerOpen} aria-controls="binx-customer-drawer" onClick={() => setDrawerOpen(true)}><span>B</span></button>
        <Link href="/" className="ex-brand-word">bin<span>X</span></Link>
      </div>
      <nav className="ex-primary-nav" aria-label="Primary navigation"><Link href="/markets"><Compass size={15}/> Markets</Link><Link href="/trade"><CandlestickChart size={15}/> Spot</Link><Link href="/assets"><Wallet size={15}/> Assets</Link><Link href="/assets#convert"><ArrowLeftRight size={15}/> Convert</Link><Link href="/discover#promotions"><Gift size={15}/> Rewards</Link></nav>
      <div className="ex-header-actions">{accountEmail ? <><Link href="/dashboard" className="ex-login ex-account-link"><UserRound size={16}/> My account</Link><span className="ex-account-email">{accountEmail}</span><SignOutButton /></> : <><Link href="/auth?mode=signin" className="ex-login">Log in</Link><Link href="/auth" className="ex-register">Register</Link></>}</div>
    </div></header>

    {drawerOpen && <div className="binx-drawer-layer">
      <button type="button" className="binx-drawer-backdrop" aria-label="Close customer sidebar" onClick={closeDrawer}/>
      <aside className="binx-customer-drawer" id="binx-customer-drawer" aria-label="BinX customer sidebar">
        <div className="binx-drawer-header"><div className="binx-drawer-brand"><span className="binx-drawer-mark">B</span><div><strong>BinX account</strong><small>Your customer workspace</small></div></div><button type="button" className="binx-drawer-close" aria-label="Close sidebar" onClick={closeDrawer}><X size={19}/></button></div>
        <section className="exchange-sidebar-account">
          <div className="exchange-sidebar-user"><span className="exchange-sidebar-avatar"><UserRound size={19}/></span><div><strong>{accountEmail ? "Your profile" : "Customer profile"}</strong><small>{accountEmail ?? "Guest preview · Not signed in"}</small></div></div>
          <Link href={accountEmail ? "/dashboard" : "/auth?mode=signin"} className="exchange-sidebar-signin" onClick={closeDrawer}>{accountEmail ? "Open account dashboard" : "Log in / Create account"} <ArrowUpRight size={12}/></Link>{accountEmail && <div className="exchange-sidebar-signout"><SignOutButton /></div>}
          <div className="exchange-sidebar-verification"><span>{accountEmail ? "Verify your account" : "Verification status"}</span><strong><i/> {accountEmail ? "Verification not started" : "Sign-in required"}</strong><small>{accountEmail ? "Complete identity checks to prepare your account for future services." : "Your identity verification status will appear here after you sign in."}</small>{accountEmail && <Link href="/dashboard#verification" onClick={closeDrawer}>Start verification <ArrowUpRight size={12}/></Link>}</div>
        </section>
        <div className="binx-drawer-section">
          <div className="binx-drawer-section-title"><UserRound/><span>PERSONAL ACCOUNT</span></div>
          <div className="binx-drawer-tiles">
            <NavLink href="/dashboard" onClick={closeDrawer}><UserRound/><strong>Profile & account</strong></NavLink>
            <NavLink href="/dashboard#verification" onClick={closeDrawer}><ShieldCheck/><strong>Identity verification</strong></NavLink>
            <NavLink href="/dashboard#settings" onClick={closeDrawer}><Settings/><strong>Account settings</strong></NavLink>
          </div>
        </div>
        <div className="binx-drawer-section">
          <div className="binx-drawer-section-title"><CandlestickChart/><span>MARKETS & TRADING</span></div>
          <div className="binx-drawer-tiles">
            <NavLink href="/markets" onClick={closeDrawer}><Compass/><strong>Markets</strong></NavLink>
            <NavLink href="/trade" onClick={closeDrawer}><CandlestickChart/><strong>Spot trading</strong></NavLink>
            <NavLink href="/trade#orders" onClick={closeDrawer}><History/><strong>Open orders</strong></NavLink>
            <NavLink href="/trade#orders" onClick={closeDrawer}><ChartNoAxesCombined/><strong>Order & trade history</strong></NavLink>
            <NavLink href="/markets#favorites" onClick={closeDrawer}><Sparkles/><strong>Favorite pairs</strong></NavLink>
            <NavLink href="/markets#alerts" onClick={closeDrawer}><Bell/><strong>Price alerts</strong></NavLink>
          </div>
        </div>
        <div className="binx-drawer-section">
          <div className="binx-drawer-section-title"><Wallet/><span>ASSETS & FINANCE</span></div>
          <div className="binx-drawer-tiles">
            <NavLink href="/assets" onClick={closeDrawer}><Wallet/><strong>Assets overview</strong></NavLink>
            <NavLink href="/assets#deposit" onClick={closeDrawer}><ArrowDownToLine/><strong>Deposit</strong></NavLink>
            <NavLink href="/assets#withdraw" onClick={closeDrawer}><ArrowUpFromLine/><strong>Withdraw</strong></NavLink>
            <NavLink href="/assets#convert" onClick={closeDrawer}><ArrowLeftRight/><strong>Convert</strong></NavLink>
            <NavLink href="/assets#history" onClick={closeDrawer}><History/><strong>Transaction history</strong></NavLink>
          </div>
        </div>
        <div className="binx-drawer-section">
          <div className="binx-drawer-section-title"><Gift/><span>PROMOTIONS & REWARDS</span></div>
          <div className="binx-drawer-tiles">
            {serviceLinks.map(item => { const Icon = item.icon; return <NavLink href={item.href} key={item.title} onClick={closeDrawer}><Icon/><strong>{item.title}</strong>{item.soon && <em>SOON</em>}</NavLink>; })}
          </div>
        </div>
        <div className="binx-drawer-section">
          <div className="binx-drawer-section-title"><ShieldCheck/><span>SECURITY & CUSTOMER CARE</span></div>
          <div className="binx-drawer-tiles">
            <NavLink href="/dashboard#security" onClick={closeDrawer}><LockKeyhole/><strong>Security centre</strong></NavLink>
            <NavLink href="/discover#support" onClick={closeDrawer}><CircleHelp/><strong>Help & support</strong></NavLink>
          </div>
        </div>
        <div className="binx-drawer-footer">BinX development preview · Customer features shown as available</div>
      </aside>
    </div>}

    <div className="ex-mobile-nav"><Link href="/markets"><Compass size={16}/>Markets</Link><Link href="/trade"><CandlestickChart size={16}/>Spot</Link><Link href="/assets"><Wallet size={16}/>Assets</Link><Link href="/assets#convert"><ArrowLeftRight size={16}/>Convert</Link><Link href="/discover#promotions"><Gift size={16}/>Rewards</Link></div>
</>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner"><div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div><div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot trading</Link><Link href="/assets">Wallet</Link><Link href="/auth">Account</Link><Link href="/discover#support">Support</Link><Link href="/discover#promotions">Promotions</Link></div><div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Not an offer to trade or hold digital assets</span></div></div></footer>;
}
