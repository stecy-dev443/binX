"use client";

import Link from "next/link";
import {
  ChevronDown, Search, UserRound, Wallet, Gift, Menu, X, Download,
  Globe2, CircleHelp, LayoutDashboard, Compass, CandlestickChart,
  Newspaper, GraduationCap, ShieldCheck, Rocket, Landmark, Coins,
  ArrowLeftRight, Sparkles, BookOpen, Headphones, CreditCard, Zap
} from "lucide-react";
import { useState } from "react";

type MenuItemData = { title: string; description: string; href?: string; badge?: string };
type MenuGroup = { title: string; items: MenuItemData[] };
type MenuData = { label: string; groups: MenuGroup[] };

const menus: MenuData[] = [
  { label: "Buy Crypto", groups: [
    { title: "Buy & sell", items: [
      { title: "Buy Crypto", description: "Buy digital assets using supported payment methods.", href: "/dashboard" },
      { title: "Credit / Debit Card", description: "Card purchases are subject to provider and regional availability.", badge: "Coming soon" },
      { title: "P2P Trading", description: "Explore peer-to-peer marketplace functionality.", badge: "Coming soon" },
      { title: "Cash Balance", description: "Manage supported fiat funding methods.", href: "/dashboard" }
    ]},
    { title: "Tools", items: [
      { title: "Convert", description: "Review supported asset conversion options.", href: "/dashboard" },
      { title: "Recurring Buy", description: "Schedule recurring purchases when enabled.", badge: "Coming soon" },
      { title: "Auto-Invest", description: "Explore scheduled investing tools.", badge: "Coming soon" }
    ]}
  ]},
  { label: "Markets", groups: [
    { title: "Market discovery", items: [
      { title: "Market Overview", description: "Explore market prices and activity.", href: "/markets" },
      { title: "Spot Markets", description: "Browse supported spot trading pairs.", href: "/markets" },
      { title: "New Listings", description: "Discover newly supported assets.", href: "/markets" },
      { title: "Market Data", description: "Review public market statistics.", href: "/markets" }
    ]},
    { title: "Market insights", items: [
      { title: "Top Gainers", description: "Assets with the strongest daily moves.", href: "/markets" },
      { title: "Top Losers", description: "Assets with the weakest daily moves.", href: "/markets" },
      { title: "Trading Data", description: "Volume and market activity reference.", href: "/markets" }
    ]}
  ]},
  { label: "Trade", groups: [
    { title: "Trading", items: [
      { title: "Spot", description: "Open the spot trading workspace.", href: "/trade" },
      { title: "Convert", description: "Simple asset conversion.", href: "/dashboard" },
      { title: "Trading Bots", description: "Automated trading tools.", badge: "Coming soon" },
      { title: "Copy Trading", description: "Strategy marketplace.", badge: "Coming soon" }
    ]},
    { title: "Orders & tools", items: [
      { title: "Open Orders", description: "Your active order records.", href: "/trade" },
      { title: "Order History", description: "Review completed order records.", href: "/trade" },
      { title: "Trading Fees", description: "Fee schedule will be published before launch.", badge: "Coming soon" }
    ]}
  ]},
  { label: "Futures", groups: [
    { title: "Derivatives", items: [
      { title: "USDⓈ-M Futures", description: "USDT-margined perpetual and delivery contracts.", badge: "Coming soon" },
      { title: "COIN-M Futures", description: "Coin-margined derivatives.", badge: "Coming soon" },
      { title: "Options", description: "Options trading products.", badge: "Coming soon" }
    ]},
    { title: "Learn", items: [
      { title: "Futures Guide", description: "Understand derivatives and their risks.", badge: "Learn" },
      { title: "Risk Disclosure", description: "Understand leverage and liquidation risk.", badge: "Learn" }
    ]}
  ]},
  { label: "Earn", groups: [
    { title: "Grow assets", items: [
      { title: "Earn Overview", description: "Explore available earning products.", badge: "Coming soon" },
      { title: "Simple Earn", description: "Flexible and locked products.", badge: "Coming soon" },
      { title: "Staking", description: "On-chain staking opportunities.", badge: "Coming soon" },
      { title: "Launchpool", description: "Eligible token launch campaigns.", badge: "Coming soon" }
    ]},
    { title: "Rewards", items: [
      { title: "Rewards Hub", description: "Tasks, points and reward vouchers.", href: "/rewards" },
      { title: "Promotions", description: "Campaigns and limited-time offers.", href: "/rewards" }
    ]}
  ]},
  { label: "Square", groups: [
    { title: "Community", items: [
      { title: "Discover", description: "Crypto community updates.", badge: "Coming soon" },
      { title: "News", description: "Digital asset news and announcements.", badge: "Coming soon" },
      { title: "Academy", description: "Guides and learning resources.", badge: "Coming soon" },
      { title: "Live", description: "Community broadcasts.", badge: "Coming soon" }
    ]},
    { title: "Stay informed", items: [
      { title: "BinX Updates", description: "Platform announcements and notices.", badge: "Coming soon" },
      { title: "Help Center", description: "Account and product support.", href: "/dashboard" }
    ]}
  ]},
  { label: "More", groups: [
    { title: "Opportunities", items: [
      { title: "Rewards Hub", description: "Complete eligible tasks and redeem vouchers.", href: "/rewards" },
      { title: "Launchpad", description: "Token launch participation.", badge: "Coming soon" },
      { title: "VIP & Institutional", description: "Services for professional clients.", badge: "Coming soon" }
    ]},
    { title: "Services", items: [
      { title: "BinX Pay", description: "Payments and transfers.", badge: "Coming soon" },
      { title: "API", description: "Developer API documentation.", badge: "Coming soon" },
      { title: "Proof of Reserves", description: "Transparency reporting.", badge: "Coming soon" },
      { title: "Support Center", description: "Get help with your account.", href: "/dashboard" }
    ]}
  ]}
];

function MenuItem({ item }: { item: MenuItemData }) {
  const content = <><span className="bx-menu-item-title">{item.title}</span><span className="bx-menu-item-desc">{item.description}</span></>;
  return item.href
    ? <Link className="bx-menu-item" href={item.href}>{content}</Link>
    : <div className="bx-menu-item is-unavailable" aria-disabled="true">{content}{item.badge && <span className="bx-coming-soon">{item.badge}</span>}</div>;
}

export function ExchangeNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return <>
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Some products are not yet enabled</span><Link href="/dashboard">Account <LayoutDashboard size={12}/></Link></div>
    <header className="ex-header bx-header">
      <div className="ex-header-inner bx-header-inner">
        <button className="bx-mobile-toggle" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? <X size={20}/> : <Menu size={20}/>}</button>
        <Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link>
        <nav className="ex-primary-nav bx-primary-nav" aria-label="Main navigation">
          {menus.map(menu => <details className="bx-nav-menu" key={menu.label}>
            <summary>{menu.label}<ChevronDown size={13}/></summary>
            <div className="bx-mega-menu">
              {menu.groups.map(group => <section className="bx-mega-group" key={group.title}>
                <h3>{group.title}</h3>
                {group.items.map(item => <MenuItem item={item} key={item.title}/>)}
              </section>)}
            </div>
          </details>)}
        </nav>
        <div className="bx-header-tools">
          <Link href="/markets" aria-label="Search markets"><Search size={18}/></Link>
          <Link href="/markets" className="bx-apps-link"><Download size={15}/> Apps</Link>
          <details className="bx-locale-menu"><summary><Globe2 size={16}/><span>EN</span></summary><div className="bx-locale-popover"><strong>Language & region</strong><span>English · USD reference</span><small>Regional settings will be configurable before launch.</small></div></details>
          <details className="bx-profile-menu"><summary aria-label="Account menu"><UserRound size={18}/></summary>
            <div className="bx-profile-popover">
              <div className="bx-profile-heading"><strong>Welcome to BinX</strong><span>Manage your account and services</span></div>
              <Link href="/auth">Log in / Register</Link>
              <Link href="/dashboard"><LayoutDashboard size={15}/> Account dashboard</Link>
              <Link href="/assets"><Wallet size={15}/> Wallet & assets</Link>
              <Link href="/rewards"><Gift size={15}/> Rewards Hub</Link>
              <Link href="/dashboard"><ShieldCheck size={15}/> Security & verification</Link>
              <Link href="/dashboard"><CircleHelp size={15}/> Help & support</Link>
            </div>
          </details>
          <Link href="/auth" className="ex-login">Log in</Link>
          <Link href="/auth" className="ex-register">Sign up</Link>
        </div>
      </div>
    </header>
    {mobileOpen && <div className="bx-mobile-drawer">
      <div className="bx-mobile-drawer-head"><strong>Explore BinX</strong><span>Products & services</span></div>
      <div className="bx-mobile-drawer-grid">
        <Link href="/markets" onClick={() => setMobileOpen(false)}><Compass size={18}/> Markets</Link>
        <Link href="/trade" onClick={() => setMobileOpen(false)}><CandlestickChart size={18}/> Spot</Link>
        <Link href="/rewards" onClick={() => setMobileOpen(false)}><Gift size={18}/> Rewards Hub</Link>
        <Link href="/assets" onClick={() => setMobileOpen(false)}><Wallet size={18}/> Assets</Link>
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}><CreditCard size={18}/> Buy Crypto</Link>
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}><ArrowLeftRight size={18}/> Convert</Link>
      </div>
      <div className="bx-mobile-drawer-section"><span>Products</span>{menus.map(menu => <details key={menu.label}><summary>{menu.label}<ChevronDown size={14}/></summary><div>{menu.groups.flatMap(group => group.items).map(item => item.href ? <Link key={item.title} href={item.href} onClick={() => setMobileOpen(false)}>{item.title}</Link> : <span key={item.title} className="is-unavailable">{item.title} · {item.badge ?? "Coming soon"}</span>)}</div></details>)}</div>
      <div className="bx-mobile-drawer-foot"><Link href="/auth" onClick={() => setMobileOpen(false)}>Log in</Link><Link href="/auth" onClick={() => setMobileOpen(false)}>Create account</Link></div>
    </div>}
    <nav className="bx-mobile-nav" aria-label="Quick navigation">
      <Link href="/"><Compass size={17}/>Home</Link>
      <Link href="/markets"><Search size={17}/>Markets</Link>
      <Link href="/trade"><CandlestickChart size={17}/>Trade</Link>
      <Link href="/rewards"><Gift size={17}/>Rewards</Link>
      <Link href="/assets"><Wallet size={17}/>Assets</Link>
    </nav>
  </>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner">
    <div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div>
    <div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot</Link><Link href="/assets">Assets</Link><Link href="/rewards">Rewards Hub</Link><Link href="/dashboard">Support</Link></div>
    <div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Product availability varies by region and integration status</span></div>
  </div></footer>;
}
