"use client";

import Link from "next/link";
import {
  ChevronDown, Search, UserRound, Wallet, Gift, Menu, X,
  Globe2, CircleHelp, LayoutDashboard, Compass, CandlestickChart,
  ShieldCheck, ArrowLeftRight, CreditCard, ChartNoAxesCombined,
  Layers, Bot, Rocket, Coins, Flame, Newspaper, GraduationCap,
  ArrowDownToLine, ArrowUpFromLine, History, Landmark, Code2,
  Headphones, MessageSquare, House, TrendingUp, WalletCards, BadgeCheck, BookOpen,
  Gift as GiftIcon, Sparkles, Send, CircleDollarSign, GraduationCap as LearnIcon,
  ChevronRight, UserCircle, Ticket, CalendarDays, Languages
} from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";

type MenuItemData = { title: string; description: string; href?: string; badge?: string };
type MenuGroup = { title: string; items: MenuItemData[] };
type MenuData = { label: string; groups: MenuGroup[] };

const menus: MenuData[] = [
  { label: "Buy Crypto", groups: [
    { title: "Buy & sell", items: [
      { title: "Buy Crypto", description: "Explore supported ways to acquire digital assets.", href: "/products/buy-crypto" },
      { title: "Credit / Debit Card", description: "Card purchases subject to provider and regional availability.", href: "/products/card-purchases", badge: "Coming soon" },
      { title: "P2P Trading", description: "Peer-to-peer marketplace and payment methods.", href: "/products/p2p", badge: "Coming soon" },
      { title: "Cash Balance", description: "Manage supported fiat funding methods.", href: "/assets" }
    ]},
    { title: "Tools", items: [
      { title: "Convert", description: "Preview asset conversion modes and quote availability.", href: "/convert" },
      { title: "Recurring Buy", description: "Schedule recurring digital asset purchases.", href: "/products/recurring-buy", badge: "Coming soon" },
      { title: "Auto-Invest", description: "Explore scheduled investing tools.", href: "/products/auto-invest", badge: "Coming soon" }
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
      { title: "Convert", description: "Simple asset conversion.", href: "/convert" },
      { title: "Trading Bots", description: "Automated trading strategies and bot management.", href: "/products/trading-bots", badge: "Coming soon" },
      { title: "Copy Trading", description: "Discover and follow eligible trading strategies.", href: "/products/copy-trading", badge: "Coming soon" }
    ]},
    { title: "Orders & tools", items: [
      { title: "Open Orders", description: "Your active order records.", href: "/trade" },
      { title: "Order History", description: "Review completed order records.", href: "/trade" },
      { title: "Trading Fees", description: "Fee schedule and maker/taker tiers will be published before launch.", href: "/products/trading-fees", badge: "Coming soon" }
    ]}
  ]},
  { label: "Futures", groups: [
    { title: "Derivatives", items: [
      { title: "USDⓈ-M Futures", description: "Open the public-data perpetual futures workspace preview.", href: "/futures", badge: "Preview" },
      { title: "COIN-M Futures", description: "Coin-margined derivatives workspace.", href: "/products/coin-m-futures", badge: "Coming soon" },
      { title: "Options", description: "Explore options contracts and risk information.", href: "/products/options", badge: "Coming soon" }
    ]},
    { title: "Learn", items: [
      { title: "Futures Guide", description: "Understand derivatives and their risks.", href: "/products/futures-guide", badge: "Learn" },
      { title: "Risk Disclosure", description: "Understand leverage and liquidation risk.", href: "/products/risk-disclosure", badge: "Learn" }
    ]}
  ]},
  { label: "Earn", groups: [
    { title: "Grow assets", items: [
      { title: "Earn Overview", description: "Explore available earning products and account areas.", href: "/products/earn", badge: "Coming soon" },
      { title: "Simple Earn", description: "Flexible and locked earning products.", href: "/products/simple-earn", badge: "Coming soon" },
      { title: "Staking", description: "On-chain staking opportunities and risks.", href: "/products/staking", badge: "Coming soon" },
      { title: "Launchpool", description: "Eligible token launch campaigns.", href: "/products/launchpool", badge: "Coming soon" }
    ]},
    { title: "Rewards", items: [
      { title: "Rewards Hub", description: "Tasks, points and reward vouchers.", href: "/rewards" },
      { title: "Promotions", description: "Campaigns and limited-time offers.", href: "/rewards" }
    ]}
  ]},
  { label: "Square", groups: [
    { title: "Community", items: [
      { title: "Discover", description: "Crypto community updates and creator content.", href: "/products/square", badge: "Coming soon" },
      { title: "News", description: "Digital asset news and platform announcements.", href: "/products/news", badge: "Coming soon" },
      { title: "Academy", description: "Guides and learning resources.", href: "/products/academy", badge: "Coming soon" },
      { title: "Live", description: "Community broadcasts and live sessions.", href: "/products/live", badge: "Coming soon" }
    ]},
    { title: "Stay informed", items: [
      { title: "BinX Updates", description: "Platform announcements and notices.", href: "/products/updates", badge: "Coming soon" },
      { title: "Help Center", description: "Account and product support.", href: "/products/support" }
    ]}
  ]},
  { label: "More", groups: [
    { title: "Opportunities", items: [
      { title: "Rewards Hub", description: "Complete eligible tasks and redeem vouchers.", href: "/rewards" },
      { title: "Launchpad", description: "Token launch participation and project information.", href: "/products/launchpad", badge: "Coming soon" },
      { title: "VIP & Institutional", description: "Services for professional and institutional clients.", href: "/products/institutional", badge: "Coming soon" }
    ]},
    { title: "Services", items: [
      { title: "BinX Pay", description: "Digital asset payments and transfers.", href: "/products/pay", badge: "Coming soon" },
      { title: "API", description: "Developer API access and documentation.", href: "/products/api", badge: "Coming soon" },
      { title: "Proof of Reserves", description: "Platform transparency and reserve reporting.", href: "/products/proof-of-reserves", badge: "Coming soon" },
      { title: "Support Center", description: "Get help with your account.", href: "/products/support" }
    ]}
  ]}
];

export function ExchangeNav() {
  const [mobileOpen, setMobileOpen] = useState(false);\n  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);\n  const [moreOpen, setMoreOpen] = useState(false);
  const pathname = usePathname();
  const walletActive = pathname.startsWith("/assets") || pathname.startsWith("/dashboard");
  const tradeActive = pathname.startsWith("/trade") || pathname.startsWith("/convert");
  const menuIsActive = (label: string) => {
    if (label === "Buy Crypto") return pathname.startsWith("/products/buy-crypto") || pathname.startsWith("/products/card-purchases") || pathname.startsWith("/products/p2p");
    if (label === "Markets") return pathname.startsWith("/markets");
    if (label === "Trade") return pathname.startsWith("/trade") || pathname.startsWith("/convert") || pathname.startsWith("/products/trading-");
    if (label === "Futures") return pathname.startsWith("/futures") || pathname.startsWith("/products/coin-m-") || pathname.startsWith("/products/options");
    if (label === "Earn") return pathname.startsWith("/products/earn") || pathname.startsWith("/products/simple-earn") || pathname.startsWith("/products/staking") || pathname.startsWith("/products/launchpool") || pathname.startsWith("/rewards");
    if (label === "Square") return pathname.startsWith("/products/square") || pathname.startsWith("/products/news") || pathname.startsWith("/products/academy") || pathname.startsWith("/products/live");
    return pathname.startsWith("/products/") || pathname.startsWith("/dashboard") || pathname.startsWith("/assets");
  };
  return <>
    <aside className="bx-sidebar" aria-label="Exchange navigation">
      <Link href="/" className="bx-sidebar-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link>
      <form className="bx-sidebar-search" action="/markets"><Search size={15}/><input name="q" aria-label="Search markets" placeholder="Search products and markets"/><kbd>/</kbd></form>
      <nav className="bx-sidebar-nav">
        <div className="bx-sidebar-section-label">OVERVIEW</div>
        <Link href="/" className="bx-sidebar-link"><Compass size={16}/>Home</Link>
        <Link href="/markets" className="bx-sidebar-link"><ChartNoAxesCombined size={16}/>Markets</Link>
        <div className="bx-sidebar-section-label">TRADE</div>
        <Link href="/trade" className="bx-sidebar-link"><CandlestickChart size={16}/>Spot</Link>
        <Link href="/convert" className="bx-sidebar-link"><ArrowLeftRight size={16}/>Convert</Link>
        <details className="bx-sidebar-group"><summary><span><Layers size={16}/>Derivatives</span><ChevronDown size={14}/></summary><div>
          <Link href="/futures">USDⓈ-M Futures <em>Preview</em></Link><Link href="/products/coin-m-futures">COIN-M Futures <em>Coming soon</em></Link><Link href="/products/options">Options <em>Coming soon</em></Link>
        </div></details>
        <Link href="/products/trading-bots" className="bx-sidebar-link"><Bot size={16}/>Trading Bots <em>Coming soon</em></Link>
        <div className="bx-sidebar-section-label">GROW</div>
        <Link href="/rewards" className="bx-sidebar-link"><Gift size={16}/>Rewards Hub</Link>
        <Link href="/products/launchpool" className="bx-sidebar-link"><Rocket size={16}/>Launchpool <em>Coming soon</em></Link>
        <Link href="/products/earn" className="bx-sidebar-link"><Coins size={16}/>Earn <em>Coming soon</em></Link>
        <div className="bx-sidebar-section-label">DISCOVER</div>
        <Link href="/markets" className="bx-sidebar-link"><Flame size={16}/>Trending</Link>
        <Link href="/products/square" className="bx-sidebar-link"><Newspaper size={16}/>Square <em>Coming soon</em></Link>
        <Link href="/products/academy" className="bx-sidebar-link"><GraduationCap size={16}/>Academy <em>Coming soon</em></Link>
        <Link href="/markets" className="bx-sidebar-link"><ChartNoAxesCombined size={16}/>Market Data</Link>
        <div className="bx-sidebar-section-label">ASSETS & ACCOUNT</div>
        <Link href="/assets" className="bx-sidebar-link"><Wallet size={16}/>Overview</Link>
        <Link href="/dashboard" className="bx-sidebar-link"><ArrowDownToLine size={16}/>Deposit</Link>
        <Link href="/dashboard" className="bx-sidebar-link"><ArrowUpFromLine size={16}/>Withdraw</Link>
        <Link href="/dashboard" className="bx-sidebar-link"><History size={16}/>Transaction History</Link>
        <Link href="/auth" className="bx-sidebar-link"><UserRound size={16}/>Account & Security</Link>
        <div className="bx-sidebar-section-label">MORE</div>
        <Link href="/products/pay" className="bx-sidebar-link"><CreditCard size={16}/>BinX Pay <em>Coming soon</em></Link>
        <Link href="/products/institutional" className="bx-sidebar-link"><Landmark size={16}/>Institutional <em>Coming soon</em></Link>
        <Link href="/products/api" className="bx-sidebar-link"><Code2 size={16}/>API <em>Coming soon</em></Link>
        <Link href="/products/support" className="bx-sidebar-link"><CircleHelp size={16}/>Help Center</Link>
      </nav>
      <div className="bx-sidebar-bottom"><span className="bx-sidebar-status-dot"/><div><strong>BinX Preview</strong><small>Some services are not enabled</small></div></div>
    </aside>
    <div className="ex-announcement bx-top-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Some products are not yet enabled</span><Link href="/dashboard">Status <LayoutDashboard size={12}/></Link></div>
    <div className="bx-mobile-appbar">
      <button type="button" className="bx-mobile-reward bx-account-trigger" aria-label="Open account and services" aria-expanded={accountDrawerOpen} onClick={() => setAccountDrawerOpen(true)}><span className="ex-brand-mark">B</span></button>
      <Link href="/dashboard" className="bx-mobile-support" aria-label="Support"><Headphones size={21}/></Link>
      <div className="bx-mobile-mode" aria-label="Choose workspace"><Link href="/" className={!walletActive ? "selected" : ""} aria-current={!walletActive ? "page" : undefined}>Exchange</Link><Link href="/assets" className={walletActive ? "selected" : ""} aria-current={walletActive ? "page" : undefined}>Wallet</Link></div>
      <Link href="/rewards" className="bx-mobile-rewards" aria-label="Rewards Hub"><Gift size={21}/></Link>
      <Link href="/dashboard" className="bx-mobile-messages" aria-label="Notifications"><MessageSquare size={21}/><i/></Link>
    </div>
    {accountDrawerOpen && <div className="bx-account-drawer-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAccountDrawerOpen(false); }}>\n      <aside className="bx-account-drawer" role="dialog" aria-modal="true" aria-label="Customer account and services">\n        <div className="bx-account-drawer-head"><div className="bx-account-brand"><span className="ex-brand-mark">B</span><strong>Bin<span>X</span></strong></div><button type="button" onClick={() => setAccountDrawerOpen(false)} aria-label="Close account menu"><X size={21}/></button></div>\n        <section className="bx-customer-card"><div className="bx-customer-avatar"><UserCircle size={27}/></div><div className="bx-customer-copy"><strong>Welcome to BinX</strong><span>Sign in to view your customer profile</span></div><Link href="/auth" onClick={() => setAccountDrawerOpen(false)}>Log in <ChevronRight size={14}/></Link></section>\n        <Link className="bx-verification-card" href="/dashboard" onClick={() => setAccountDrawerOpen(false)}><span className="bx-verification-icon"><BadgeCheck size={18}/></span><span><strong>Identity verification</strong><small>Sign in to view your verification status</small></span><span className="bx-verification-status">View <ChevronRight size={13}/></span></Link>\n        <div className="bx-drawer-section-title">PROMOTIONS</div>\n        <Link className="bx-promotion-banner" href="/rewards" onClick={() => setAccountDrawerOpen(false)}><span className="bx-promotion-icon"><GiftIcon size={21}/></span><span><strong>Promotions & Rewards</strong><small>Discover campaigns, bonuses and reward updates</small></span><ChevronRight size={16}/></Link>\n        <div className="bx-drawer-section-title">RECOMMENDED FOR YOU</div>\n        <div className="bx-recommended-grid">\n          <Link href="/products/p2p" onClick={() => setAccountDrawerOpen(false)}><span><ArrowLeftRight size={18}/></span><strong>P2P</strong><small>Buy & sell</small></Link>\n          <Link href="/products/academy" onClick={() => setAccountDrawerOpen(false)}><span><BookOpen size={18}/></span><strong>Learn</strong><small>BinX Academy</small></Link>\n          <Link href="/products/earn" onClick={() => setAccountDrawerOpen(false)}><span><CircleDollarSign size={18}/></span><strong>Earn</strong><small>Grow assets</small></Link>\n          <Link href="/products/alpha" onClick={() => setAccountDrawerOpen(false)}><span><Sparkles size={18}/></span><strong>Alpha</strong><small>Early projects</small></Link>\n          <Link href="/convert" onClick={() => setAccountDrawerOpen(false)}><span><Coins size={18}/></span><strong>Convert</strong><small>Swap assets</small></Link>\n          <Link href="/products/word-of-the-day" onClick={() => setAccountDrawerOpen(false)}><span><Languages size={18}/></span><strong>Word of the Day</strong><small>Learn crypto terms</small></Link>\n          <Link href="/products/pay" onClick={() => setAccountDrawerOpen(false)}><span><Send size={18}/></span><strong>BinX Pay</strong><small>Crypto payments</small></Link>\n          <Link href="/products/red-packet" onClick={() => setAccountDrawerOpen(false)}><span><Ticket size={18}/></span><strong>Red Packet</strong><small>Send & receive gifts</small></Link>\n        </div>\n        <button type="button" className="bx-drawer-more-toggle" aria-expanded={moreOpen} onClick={() => setMoreOpen(v => !v)}><span><Menu size={17}/> More services</span>{moreOpen ? <ChevronDown size={17}/> : <ChevronRight size={17}/>}</button>\n        {moreOpen && <div className="bx-drawer-more-list">\n          <Link href="/markets" onClick={() => setAccountDrawerOpen(false)}>Markets & new listings</Link><Link href="/trade" onClick={() => setAccountDrawerOpen(false)}>Spot trading & orders</Link><Link href="/futures" onClick={() => setAccountDrawerOpen(false)}>Futures & derivatives</Link><Link href="/products/trading-bots" onClick={() => setAccountDrawerOpen(false)}>Trading bots</Link><Link href="/products/copy-trading" onClick={() => setAccountDrawerOpen(false)}>Copy trading</Link><Link href="/products/launchpad" onClick={() => setAccountDrawerOpen(false)}>Launchpad</Link><Link href="/products/staking" onClick={() => setAccountDrawerOpen(false)}>Staking</Link><Link href="/products/institutional" onClick={() => setAccountDrawerOpen(false)}>VIP & Institutional</Link><Link href="/products/api" onClick={() => setAccountDrawerOpen(false)}>Developer API</Link><Link href="/products/proof-of-reserves" onClick={() => setAccountDrawerOpen(false)}>Proof of Reserves</Link><Link href="/products/support" onClick={() => setAccountDrawerOpen(false)}>Help & Support</Link><Link href="/dashboard" onClick={() => setAccountDrawerOpen(false)}>Account settings & security</Link>\n        </div>}\n        <div className="bx-account-drawer-foot"><span><ShieldCheck size={14}/> BinX customer services</span><small>Some products are in development preview and are not yet enabled.</small></div>\n      </aside>\n    </div>}\n    <header className="ex-header bx-header">
      <div className="ex-header-inner bx-header-inner">
        <button className="bx-mobile-toggle" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? <X size={20}/> : <Menu size={20}/>}</button>
        <Link href="/" className="ex-brand bx-mobile-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link>
        <form className="bx-global-search" action="/markets"><Search size={16}/><input name="q" aria-label="Search coins, trading pairs and products" placeholder="Search coins, trading pairs, products"/><kbd>/</kbd></form>
        <div className="bx-header-tools">
          <Link href="/markets" aria-label="Markets"><ChartNoAxesCombined size={17}/></Link>
          <details className="bx-locale-menu"><summary><Globe2 size={16}/><span>EN</span></summary><div className="bx-locale-popover"><strong>Language & region</strong><span>English · USD reference</span><small>Regional settings will be configurable before launch.</small></div></details>
          <details className="bx-profile-menu"><summary aria-label="Account menu"><UserRound size={18}/></summary><div className="bx-profile-popover">
            <div className="bx-profile-heading"><strong>Welcome to BinX</strong><span>Manage your account and services</span></div>
            <Link href="/auth">Log in / Register</Link><Link href="/dashboard"><LayoutDashboard size={15}/> Account dashboard</Link><Link href="/assets"><Wallet size={15}/> Wallet & assets</Link><Link href="/rewards"><Gift size={15}/> Rewards Hub</Link><Link href="/dashboard"><ShieldCheck size={15}/> Security & verification</Link><Link href="/dashboard"><CircleHelp size={15}/> Help & support</Link>
          </div></details>
          <Link href="/auth" className="ex-login">Log in</Link><Link href="/auth" className="ex-register">Sign up</Link>
        </div>
      </div>
    </header>
    <nav className="bx-product-nav" aria-label="BinX products">
      {menus.map(menu => (
        <details className={`bx-nav-menu${menuIsActive(menu.label) ? " is-current" : ""}`} key={menu.label}>
          <summary aria-current={menuIsActive(menu.label) ? "page" : undefined}><span>{menu.label}</span><ChevronDown size={13}/></summary>
          <div className="bx-mega-menu">
            {menu.groups.map(group => (
              <section className="bx-mega-group" key={group.title}>
                <h3>{group.title}</h3>
                {group.items.map(item => item.href ? (
                  <Link className="bx-menu-item" href={item.href} key={item.title}>
                    <span className="bx-menu-item-title">{item.title}</span>
                    {item.badge && <span className="bx-coming-soon">{item.badge}</span>}
                    <span className="bx-menu-item-desc">{item.description}</span>
                  </Link>
                ) : (
                  <div className="bx-menu-item is-unavailable" aria-disabled="true" key={item.title}>
                    <span className="bx-menu-item-title">{item.title}</span>
                    <span className="bx-coming-soon">{item.badge ?? "Coming soon"}</span>
                    <span className="bx-menu-item-desc">{item.description}</span>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </details>
      ))}
    </nav>
    <nav className="bx-bottom-nav" aria-label="Primary navigation">
      <Link href="/" className={pathname === "/" ? "is-active" : ""} aria-current={pathname === "/" ? "page" : undefined}><House size={21}/><span>Home</span></Link>
      <Link href="/markets" className={pathname.startsWith("/markets") ? "is-active" : ""} aria-current={pathname.startsWith("/markets") ? "page" : undefined}><TrendingUp size={21}/><span>Markets</span></Link>
      <Link href="/trade" className={tradeActive ? "is-active" : ""} aria-current={tradeActive ? "page" : undefined}><CandlestickChart size={21}/><span>Trade</span></Link>
      <Link href="/futures" className={pathname.startsWith("/futures") ? "is-active" : ""} aria-current={pathname.startsWith("/futures") ? "page" : undefined}><Layers size={21}/><span>Futures</span></Link>
      <Link href="/assets" className={pathname.startsWith("/assets") || pathname.startsWith("/dashboard") ? "is-active" : ""} aria-current={pathname.startsWith("/assets") || pathname.startsWith("/dashboard") ? "page" : undefined}><WalletCards size={21}/><span>Wallet</span></Link>
    </nav>
    {mobileOpen && <div className="bx-mobile-drawer">
      <div className="bx-mobile-drawer-head"><strong>Explore BinX</strong><span>Products & services</span></div>
      <div className="bx-mobile-drawer-grid">
        <Link href="/markets" onClick={() => setMobileOpen(false)}><Compass size={18}/> Markets</Link><Link href="/trade" onClick={() => setMobileOpen(false)}><CandlestickChart size={18}/> Spot</Link><Link href="/futures" onClick={() => setMobileOpen(false)}><Layers size={18}/> USDⓈ-M Futures</Link><Link href="/rewards" onClick={() => setMobileOpen(false)}><Gift size={18}/> Rewards Hub</Link><Link href="/assets" onClick={() => setMobileOpen(false)}><Wallet size={18}/> Assets</Link><Link href="/products/buy-crypto" onClick={() => setMobileOpen(false)}><CreditCard size={18}/> Buy Crypto</Link><Link href="/convert" onClick={() => setMobileOpen(false)}><ArrowLeftRight size={18}/> Convert</Link>
      </div>
      <div className="bx-mobile-drawer-section"><span>Products</span>{menus.map(menu => <details key={menu.label}><summary>{menu.label}<ChevronDown size={14}/></summary><div>{menu.groups.flatMap(group => group.items).map(item => item.href ? <Link key={item.title} href={item.href} onClick={() => setMobileOpen(false)}>{item.title}</Link> : <span key={item.title} className="is-unavailable">{item.title} · {item.badge ?? "Coming soon"}</span>)}</div></details>)}</div>
      <div className="bx-mobile-drawer-foot"><Link href="/auth" onClick={() => setMobileOpen(false)}>Log in</Link><Link href="/auth" onClick={() => setMobileOpen(false)}>Create account</Link></div>
    </div>}
  </>;
}

export function ExchangeFooter() {
  return <footer className="ex-footer"><div className="ex-footer-inner">
    <div><Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link><p>Digital finance, with clarity.</p></div>
    <div className="ex-footer-links"><Link href="/markets">Markets</Link><Link href="/trade">Spot</Link><Link href="/assets">Assets</Link><Link href="/rewards">Rewards Hub</Link><Link href="/dashboard">Support</Link></div>
    <div className="ex-footer-bottom"><span>© {new Date().getFullYear()} BinX</span><span>Development preview · Product availability varies by region and integration status</span></div>
  </div></footer>;
}
