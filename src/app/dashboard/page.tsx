import Link from "next/link";
import type { ElementType, ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  ArrowDownToLine, ArrowLeftRight, ArrowUpRight, Bell, BookOpen,
  CandlestickChart, ChevronRight, CircleHelp, Compass, Gift,
  LayoutDashboard, LockKeyhole, ShieldCheck, UserRound, Wallet,
  History, Users, Sparkles, Settings, ChartNoAxesCombined
} from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";
import { SignOutButton } from "@/components/sign-out-button";
import "./dashboard.css";

type WalletBalance = {
  wallet_account_id: string;
  currency_code: string;
  currency_name: string;
  minor_unit: number;
  status: string;
  posted_balance_minor: string;
  reserved_minor: string;
  available_minor: string;
};

function SidebarLink({ href, icon: Icon, children, active = false, badge }: {
  href: string; icon: ElementType; children: ReactNode; active?: boolean; badge?: string;
}) {
  return <Link href={href} className={`bx-account-nav-link${active ? " active" : ""}`}>
    <Icon size={17} strokeWidth={1.8}/><span>{children}</span>{badge && <small>{badge}</small>}
  </Link>;
}

export default async function DashboardPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth?error=configuration");
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  let wallets: WalletBalance[] = [];
  let walletUnavailable = false;
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("get_wallet_balances", { p_owner_id: user.id });
    if (error) throw error;
    wallets = (data ?? []) as WalletBalance[];
  } catch {
    walletUnavailable = true;
  }

  const metadataName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const firstName = metadataName ? metadataName.split(/\s+/)[0] : "there";
  const displayName = metadataName || user.email || "BinX customer";
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <main className="bx-account-app">
      <header className="bx-account-topbar">
        <div className="bx-account-brand-wrap">
          <Link className="bx-account-brand" href="/"><span className="bx-account-brand-mark">B</span><span>bin<span>X</span></span></Link>
          <span className="bx-account-divider"/>
          <nav className="bx-account-topnav" aria-label="Main navigation">
            <Link href="/markets">Buy Crypto</Link>
            <Link href="/markets">Markets</Link>
            <Link href="/trade">Trade</Link>
            <Link href="/discover#learn-earn">Earn</Link>
            <Link href="/discover">Discover</Link>
          </nav>
        </div>
        <div className="bx-account-top-actions">
          <Link href="/markets" className="bx-account-search"><Compass size={16}/><span>Explore markets</span></Link>
          <Link href="/assets#deposit" className="bx-account-deposit"><ArrowDownToLine size={15}/> Deposit</Link>
          <Link href="/discover#support" className="bx-account-icon-btn" aria-label="Help and support"><CircleHelp size={17}/></Link>
          <div className="bx-account-user"><span className="bx-account-avatar">{initials}</span><span className="bx-account-user-name">{displayName}</span></div>
          <SignOutButton />
        </div>
      </header>

      <div className="bx-account-layout">
        <aside className="bx-account-sidebar" aria-label="Account navigation">
          <div className="bx-sidebar-profile">
            <span className="bx-sidebar-avatar">{initials}</span>
            <div><strong>{displayName}</strong><small>Personal account</small></div>
          </div>
          <div className="bx-sidebar-group">
            <span className="bx-sidebar-label">OVERVIEW</span>
            <SidebarLink href="/dashboard" icon={LayoutDashboard} active>Dashboard</SidebarLink>
          </div>
          <div className="bx-sidebar-group">
            <span className="bx-sidebar-label">ASSETS</span>
            <SidebarLink href="/assets" icon={Wallet}>Asset overview</SidebarLink>
            <SidebarLink href="/assets#deposit" icon={ArrowDownToLine}>Deposit</SidebarLink>
            <SidebarLink href="/assets#withdraw" icon={ArrowUpRight}>Withdraw</SidebarLink>
            <SidebarLink href="/assets#convert" icon={ArrowLeftRight}>Convert</SidebarLink>
            <SidebarLink href="/assets#history" icon={History}>Transaction history</SidebarLink>
          </div>
          <div className="bx-sidebar-group">
            <span className="bx-sidebar-label">ORDERS</span>
            <SidebarLink href="/trade#orders" icon={CandlestickChart}>Spot orders</SidebarLink>
            <SidebarLink href="/trade#orders" icon={ChartNoAxesCombined}>Order history</SidebarLink>
            <SidebarLink href="/trade#orders" icon={History}>Trade history</SidebarLink>
          </div>
          <div className="bx-sidebar-group">
            <span className="bx-sidebar-label">REWARDS & COMMUNITY</span>
            <SidebarLink href="/discover#promotions" icon={Gift}>Rewards hub</SidebarLink>
            <SidebarLink href="/discover#promotions" icon={Users}>Referrals</SidebarLink>
            <SidebarLink href="/discover#p2p" icon={Users} badge="Soon">P2P marketplace</SidebarLink>
            <SidebarLink href="/discover#learn-earn" icon={BookOpen} badge="Soon">Learn & Earn</SidebarLink>
            <SidebarLink href="/discover#binx-alpha" icon={Sparkles} badge="Soon">BinX Alpha</SidebarLink>
          </div>
          <div className="bx-sidebar-group">
            <span className="bx-sidebar-label">ACCOUNT & SECURITY</span>
            <SidebarLink href="/dashboard#verification" icon={ShieldCheck}>Identity verification</SidebarLink>
            <SidebarLink href="/dashboard#security" icon={LockKeyhole}>Security centre</SidebarLink>
            <SidebarLink href="/dashboard#settings" icon={Settings}>Account settings</SidebarLink>
            <SidebarLink href="/discover#support" icon={CircleHelp}>Help & support</SidebarLink>
          </div>
          <div className="bx-sidebar-footer"><span className="bx-sidebar-status-dot"/> BinX customer account <small>Development preview</small></div>
        </aside>

        <section className="bx-account-content">
          <div className="bx-account-breadcrumb"><Link href="/">Home</Link><ChevronRight size={13}/><span>Dashboard</span></div>
          <div className="bx-account-welcome">
            <div><span className="bx-account-eyebrow">ACCOUNT OVERVIEW</span><h1>Welcome{firstName === "there" ? "" : `, ${firstName}`} 👋</h1><p>Manage your account, explore markets and keep track of your assets from one place.</p></div>
            <div className="bx-account-identity"><span className="bx-account-avatar large">{initials}</span><div><strong>{displayName}</strong><small>{user.email}</small><span className="bx-identity-state"><i/> Identity verification not started</span></div></div>
          </div>

          <section className="bx-account-getstarted" aria-labelledby="get-started-heading">
            <div className="bx-account-section-head"><div><span className="bx-account-eyebrow">YOUR NEXT STEPS</span><h2 id="get-started-heading">Get started with BinX</h2></div><span className="bx-account-preview-tag">ACCOUNT SETUP</span></div>
            <div className="bx-getstarted-grid">
              <article className="bx-getstarted-card bx-verification-card" id="verification">
                <div className="bx-getstarted-card-head"><span className="bx-getstarted-icon"><ShieldCheck size={20}/></span><span className="bx-card-state">ACTION NEEDED</span></div>
                <h3>Verify your identity</h3><p>Complete identity checks when the secure verification service is available. This helps prepare your account for regulated services.</p>
                <span className="bx-card-link disabled">Verification not available yet</span>
              </article>
              <article className="bx-getstarted-card">
                <div className="bx-getstarted-card-head"><span className="bx-getstarted-icon"><ArrowDownToLine size={20}/></span><span className="bx-card-state neutral">FUNDING</span></div>
                <h3>Deposit funds</h3><p>Review available funding options and their status before moving money into your account.</p>
                <Link href="/assets#deposit" className="bx-card-link">View deposit options <ArrowUpRight size={14}/></Link>
              </article>
              <article className="bx-getstarted-card">
                <div className="bx-getstarted-card-head"><span className="bx-getstarted-icon"><CandlestickChart size={20}/></span><span className="bx-card-state neutral">EXPLORE</span></div>
                <h3>Explore the markets</h3><p>Follow supported assets, compare market movements and explore the spot trading workspace.</p>
                <Link href="/markets" className="bx-card-link">Explore markets <ArrowUpRight size={14}/></Link>
              </article>
            </div>
          </section>

          <section className="bx-account-assets" aria-labelledby="assets-heading">
            <div className="bx-account-section-head"><div><span className="bx-account-eyebrow">YOUR MONEY</span><h2 id="assets-heading">Estimated total value</h2><p>Balances below come from your private BinX wallet ledger.</p></div><Link href="/assets" className="bx-section-action">Asset details <ArrowUpRight size={14}/></Link></div>
            {walletUnavailable ? <div className="bx-account-empty"><Wallet size={22}/><div><strong>Wallet information is temporarily unavailable</strong><p>Your sign-in is active. Please try refreshing your assets later.</p></div><Link href="/assets">Open assets</Link></div>
            : wallets.length === 0 ? <div className="bx-account-empty"><Wallet size={22}/><div><strong>No wallet balances yet</strong><p>Open a wallet in Assets. Creating a wallet does not deposit funds or create a balance.</p></div><Link href="/assets">Set up wallet <ArrowUpRight size={14}/></Link></div>
            : <div className="bx-account-wallet-grid">{wallets.map(wallet => <article className="bx-account-wallet-card" key={wallet.wallet_account_id}><div className="bx-wallet-card-top"><span className="bx-wallet-currency">{wallet.currency_code.slice(0,1)}</span><span className="bx-wallet-status">{wallet.status.replace(/_/g," ")}</span></div><small>{wallet.currency_name}</small><strong>{formatMinorUnits(BigInt(wallet.posted_balance_minor),wallet.minor_unit)} <em>{wallet.currency_code}</em></strong><div className="bx-wallet-breakdown"><span>Available <b>{formatMinorUnits(BigInt(wallet.available_minor),wallet.minor_unit)}</b></span><span>Reserved <b>{formatMinorUnits(BigInt(wallet.reserved_minor),wallet.minor_unit)}</b></span></div></article>)}</div>}
          </section>

          <section className="bx-account-markets">
            <div className="bx-account-section-head"><div><span className="bx-account-eyebrow">DISCOVER BINX</span><h2>Explore more services</h2><p>Move around your customer workspace.</p></div></div>
            <div className="bx-service-grid">
              <Link href="/trade" className="bx-service-tile"><span><CandlestickChart size={19}/></span><div><strong>Spot trading</strong><small>Charts and market depth references</small></div><ArrowUpRight size={15}/></Link>
              <Link href="/assets#convert" className="bx-service-tile"><span><ArrowLeftRight size={19}/></span><div><strong>Convert</strong><small>Compare indicative currency rates</small></div><ArrowUpRight size={15}/></Link>
              <Link href="/discover#promotions" className="bx-service-tile"><span><Gift size={19}/></span><div><strong>Promotions & rewards</strong><small>Explore campaigns and announcements</small></div><ArrowUpRight size={15}/></Link>
              <Link href="/discover#support" className="bx-service-tile"><span><CircleHelp size={19}/></span><div><strong>Help centre</strong><small>Get support and learn about BinX</small></div><ArrowUpRight size={15}/></Link>
            </div>
          </section>
          <p className="bx-account-footnote">BinX is in development preview. Trading, deposits and withdrawals are only available when the required integrations, liquidity, risk controls and approvals are operational. Never share your password or verification codes with anyone.</p>
        </section>
      </div>
    </main>
  );
}
