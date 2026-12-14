"use client";

import Link from "next/link";
import {
  ArrowLeftRight, BookOpen, ChevronDown, CircleHelp, Coins, Compass,
  Gift, Globe2, LayoutDashboard, Search, ShieldCheck, Sparkles,
  Wallet, CandlestickChart, ChartNoAxesCombined, UserRound, Landmark,
  Newspaper, Rocket, GraduationCap, Headphones, Menu, X
} from "lucide-react";

const menus = [
  { label: "Buy Crypto", groups: [
    { title: "Buy & sell", items: [["Buy Crypto", "Buy digital assets using supported payment methods.", "/dashboard"], ["Credit / Debit Card", "Card purchase availability depends on region and provider.", null], ["P2P Trading", "Peer-to-peer marketplace and payment methods.", null], ["Cash Balance", "Manage supported fiat funding methods.", "/dashboard"]] },
    { title: "Tools", items: [["Convert", "Review supported asset conversion options.", "/dashboard"], ["Recurring Buy", "Schedule recurring purchases when enabled.", null]] }
  ]},
  { label: "Markets", groups: [
    { title: "Market discovery", items: [["Market Overview", "Prices, market activity and market highlights.", "/markets"], ["Spot Markets", "Browse spot trading pairs.", "/markets"], ["New Listings", "Discover newly supported assets.", "/markets"], ["Market Data", "Explore market statistics and reference data.", "/markets"]] },
    { title: "Research", items: [["Top Gainers", "Assets with the strongest 24-hour moves.", "/markets"], ["Top Losers", "Assets with the weakest 24-hour moves.", "/markets"], ["Trading Data", "Market activity and volume data.", "/markets"]] }
  ]},
  { label: "Trade", groups: [
    { title: "Trading", items: [["Spot", "Spot trading workspace.", "/trade"], ["Convert", "Simple asset conversion.", "/dashboard"], ["Trading Bots", "Automated trading tools — not yet enabled.", null], ["Copy Trading", "Follow eligible strategy providers — not yet enabled.", null]] },
    { title: "Manage", items: [["Open Orders", "Review orders when the execution engine is connected.", "/dashboard"], ["Order History", "Your account order records.", "/dashboard"], ["Trading Fees", "Fee schedule will appear when configured.", null]] }
  ]},
  { label: "Futures", groups: [
    { title: "Derivatives", items: [["USDⓈ-M Futures", "USDT-margined perpetual and delivery contracts.", null], ["COIN-M Futures", "Coin-margined contracts.", null], ["Options", "Options trading products.", null]] },
    { title: "Learn", items: [["Futures Guide", "Understand derivatives and their risks.", null], ["Risk Disclosure", "Derivatives carry substantial risk.", null]] }
  ]},
  { label: "Earn", groups: [
    { title: "Grow assets", items: [["Overview", "Explore available earning products.", null], ["Simple Earn", "Flexible and locked products, when enabled.", null], ["Staking", "On-chain staking opportunities.", null], ["Launchpool", "Participate in eligible token launches.", null]] },
    { title: "More", items: [["Rewards Hub", "Tasks, points and reward vouchers.", "/rewards"], ["Promotions", "Campaigns and limited-time offers.", "/rewards"]] }
  ]},
  { label: "Square", groups: [
    { title: "Community", items: [["Discover", "Crypto community updates.", null], ["News", "Digital asset news and announcements.", null], ["Academy", "Guides and learning resources.", null], ["Live", "Live community broadcasts.", null]] },
    { title: "Stay informed", items: [["BinX Updates", "Platform announcements and notices.", null], ["Help Center", "Account and product support.", null]] }
  ]},
  { label: "More", groups: [
    { title: "Opportunities", items: [["Rewards Hub", "Complete tasks and redeem available rewards.", "/rewards"], ["Launchpad", "Token launch participation, when available.", null], ["Launchpool", "Earn from eligible launch campaigns.", null], ["VIP & Institutional", "Services for professional and institutional clients.", null]] },
    { title: "Services", items: [["BinX Pay", "Payments and transfers — availability pending.", null], ["API", "Developer API documentation.", null], ["Proof of Reserves", "Transparency reporting, when published.", null], ["Support Center", "Get help with your account.", "/dashboard"]] }
  ]}
];

function MenuItem({ item }: { item: [string, string, string | null] }) {
  const [title, description, href] = item;
  const content = <><span className="bx-menu-item-title">{title}</span><span className="bx-menu-item-desc">{description}</span></>;
  return href ? <Link className="bx-menu-item" href={href}>{content}</Link> : <div className="bx-menu-item is-unavailable" aria-disabled="true">{content}<span className="bx-coming-soon">Unavailable</span></div>;
}

export function ExchangeNav() {
  return <>
    <div className="ex-announcement"><span className="ex-dot"/> BINX DEVELOPMENT PREVIEW <span className="ex-announcement-copy">· Some products are not yet enabled</span><Link href="/dashboard">Account <LayoutDashboard size={12}/></Link></div>
    <header className="ex-header bx-header">
      <div className="ex-header-inner bx-header-inner">
        <Link href="/" className="ex-brand"><span className="ex-brand-mark">B</span><span>bin<span>X</span></span></Link>
        <nav className="ex-primary-nav bx-primary-nav" aria-label="Main navigation">
          {menus.map(menu => <details className="bx-nav-menu" key={menu.label}>
            <summary>{menu.label}<ChevronDown size={13}/></summary>
            <div className="bx-mega-menu">
              {menu.groups.map(group => <section className="bx-mega-group" key={group.title}>
                <h3>{group.title}</h3>
                {group.items.map(item => <MenuItem item={item as [string,string,string|null]} key={item[0]}/>)}
              </section>)}
            </div>
          </details>)}
        </nav>
        <div className="bx-header-tools">
          <Link href="/markets" aria-label="Search markets"><Search size={18}/></Link>
          <details className="bx-profile-menu"><summary aria-label="Account menu"><UserRound size={18}/></summary>
            <div className="bx-profile-popover">
              <div className="bx-profile-heading"><strong>Welcome to BinX</strong><span>Manage your account and services</span></div>
              <Link href="/auth">Log in / Register</Link>
              <Link href="/dashboard">Account dashboard</Link>
              <Link href="/assets">Wallet & assets</Link>
              <Link href="/rewards"><Gift size={15}/> Rewards Hub</Link>
              <Link href="/dashboard">Security & verification</Link>
              <Link href="/dashboard">Help & support</Link>
            </div>
          </details>
          <Link href="/auth" className="ex-login">Log in</Link>
          <Link href="/auth" className="ex-register">Sign up</Link>
        </div>
      </div>
    </header>
    <nav className="bx-mobile-nav" aria-label="Mobile navigation">
      <Link href="/markets"><Compass size={17}/>Markets</Link>
      <Link href="/trade"><CandlestickChart size={17}/>Trade</Link>
      <Link href="/rewards"><Gift size={17}/>Rewards</Link>
      <Link href="/assets"><Wallet size={17}/>Assets</Link>
      <Link href="/dashboard"><UserRound size={17}/>Account</Link>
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
