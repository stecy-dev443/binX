import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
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

export default async function DashboardPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth?error=configuration");
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  let staffRole: string | null = null;
  try {
    const roleService = createSupabaseAdminClient();
    const { data: staffProfile } = await roleService.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
    if (staffProfile?.staff_status === "active") staffRole = staffProfile.role;
  } catch {
    // Customer dashboard remains available if the staff-role lookup is temporarily unavailable.
  }
  if (staffRole === "support") redirect("/support");
  if (staffRole === "admin" || staffRole === "finance_admin") redirect("/admin");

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

  return (
    <main className="exchange-page customer-account-page">
      <ExchangeNav />
      <div className="customer-account-layout">
        <aside className="customer-account-sidebar" aria-label="Account navigation">
          <div className="customer-sidebar-title">ACCOUNT CENTRE</div>
          <Link className="customer-sidebar-link active" href="/dashboard"><span>⌂</span> Dashboard</Link>
          <div className="customer-sidebar-group">ASSETS</div>
          <Link className="customer-sidebar-link" href="/assets"><span>◈</span> Overview</Link>
          <Link className="customer-sidebar-link" href="/assets?funding=deposit"><span>↓</span> Deposit</Link>
          <Link className="customer-sidebar-link" href="/assets?funding=withdraw"><span>↑</span> Withdraw</Link>
          <Link className="customer-sidebar-link" href="/assets#exchange"><span>⇄</span> Convert</Link>
          <div className="customer-sidebar-group">MARKETS & ORDERS</div>
          <Link className="customer-sidebar-link" href="/markets"><span>⌁</span> Markets</Link>
          <Link className="customer-sidebar-link" href="/trade"><span>▥</span> Spot trading</Link>
          <Link className="customer-sidebar-link" href="/trade#orders"><span>◷</span> Order history</Link>
          <div className="customer-sidebar-group">ACCOUNT & SUPPORT</div>
          <Link className="customer-sidebar-link" href="/dashboard#verification"><span>✓</span> Verification</Link>
          <Link className="customer-sidebar-link" href="/dashboard#settings"><span>⚙</span> Settings</Link>
          <Link className="customer-sidebar-link" href="/discover#support"><span>?</span> Help & support</Link>
          <div className="customer-sidebar-foot">BinX account workspace</div>
        </aside>
        <div className="customer-dashboard">
          <header className="customer-account-heading">
            <div><span className="customer-eyebrow">ACCOUNT OVERVIEW</span><h1>Dashboard</h1><p>Manage your account, wallets and exchange activity.</p></div>
            <div className="customer-profile-chip"><span className="customer-profile-avatar">{(metadataName || user.email || "B").slice(0,1).toUpperCase()}</span><div><strong>{metadataName || "BinX customer"}</strong><small>{user.email}</small></div></div>
          </header>

          <section className="customer-welcome">
            <div className="customer-hero-card">
              <span className="customer-eyebrow">YOUR BINX ACCOUNT</span>
              <h2>Welcome{firstName === "there" ? " to BinX" : `, ${firstName}`}.</h2>
              <p>Your account sign-in is active. Explore markets, manage your wallets and follow the steps needed before money movement and trading are enabled.</p>
              <div className="customer-hero-actions">
                <Link className="customer-primary-link" href="/markets">Explore markets</Link>
                <Link className="customer-secondary-link" href="/assets">View my assets</Link>
              </div>
            </div>
            <aside className="customer-status-card">
              <div className="customer-status-top"><span className="customer-status-icon" aria-hidden="true">✓</span><span className="customer-status-pill">Sign-in active</span></div>
              <div><h2>Account access is ready</h2><p>Identity verification and transaction permissions are handled separately. BinX will show the status before any restricted service is enabled.</p></div>
            </aside>
          </section>

          <section className="customer-section" id="getting-started">
            <div className="customer-section-heading"><div><span className="customer-eyebrow">GETTING STARTED</span><h2>Account setup</h2><p>Your next steps, in one place.</p></div></div>
            <div className="customer-grid">
              <Link className="customer-action-card" href="/dashboard#verification"><span className="customer-action-icon">01</span><strong>Identity verification</strong><span>Review verification availability and account requirements.</span></Link>
              <Link className="customer-action-card" href="/assets?funding=deposit"><span className="customer-action-icon">02</span><strong>Deposit funds</strong><span>Open the M-Pesa funding panel and check the current provider status.</span></Link>
              <Link className="customer-action-card" href="/markets"><span className="customer-action-icon">03</span><strong>Explore markets</strong><span>Browse supported assets and follow market movements.</span></Link>
            </div>
          </section>

          <section className="customer-section" id="wallet-overview">
            <div className="customer-section-heading"><div><span className="customer-eyebrow">YOUR MONEY</span><h2>Wallet overview</h2><p>Your balances are private to your account.</p></div><Link className="customer-inline-link" href="/assets">Open assets workspace ↗</Link></div>
            ${walletUnavailable ? `
              <div className="customer-info-panel"><h3>Your wallet is temporarily unavailable</h3><p>Please try again later. Your account and sign-in are not affected.</p></div>
            ` : wallets.length === 0 ? `
              <div className="customer-wallet-panel"><div><h3>Set up your first wallet</h3><p>Choose a currency to create your wallet. Opening a wallet does not deposit money or create a balance.</p></div><div className="customer-wallet-form"><OpenWalletForm /></div></div>
            ` : `
              <div className="customer-wallet-list">${wallets.map(wallet => `
                <article className="customer-wallet-card" key={wallet.wallet_account_id}>
                  <span className="customer-status-pill">${wallet.status.replace(/_/g, " ")}</span>
                  <h3>${wallet.currency_code} · ${wallet.currency_name}</h3>
                  <small>Available balance</small>
                  <div className="customer-wallet-balance">${formatMinorUnits(BigInt(wallet.available_minor), wallet.minor_unit)} ${wallet.currency_code}</div>
                  <p>Reserved: ${formatMinorUnits(BigInt(wallet.reserved_minor), wallet.minor_unit)} ${wallet.currency_code}</p>
                </article>
              `).join("")}</div>
            `}
          </section>

          <section className="customer-section" id="funding">
            <div className="customer-section-heading"><div><span className="customer-eyebrow">FUNDING & TRANSFERS</span><h2>Wallet actions</h2><p>Open each action in its dedicated wallet panel.</p></div></div>
            <div className="customer-info-grid">
              <article className="customer-info-panel"><h3>Deposit with M-Pesa</h3><p>Start an STK prompt from your Assets workspace. A deposit only appears in your balance after Safaricom verification and ledger posting.</p><Link className="customer-inline-link" href="/assets?funding=deposit">Open deposit panel ↗</Link></article>
              <article className="customer-info-panel"><h3>Withdraw to M-Pesa</h3><p>Withdrawal requests are subject to the configured fee schedule, review and payout verification. Requests remain paused until enabled by Admin.</p><Link className="customer-inline-link" href="/assets?funding=withdraw">Open withdrawal panel ↗</Link></article>
            </div>
          </section>

          <section className="customer-section" id="verification">
            <div className="customer-section-heading"><div><span className="customer-eyebrow">ACCOUNT SECURITY</span><h2>Verification & security</h2><p>Account access and identity checks are separate controls.</p></div></div>
            <div className="customer-info-grid">
              <article className="customer-info-panel"><h3>Identity verification</h3><p>Verification workflow availability will be shown here when the identity provider is connected. Do not send identity documents through chat or email.</p><span className="customer-status-pill">Provider setup pending</span></article>
              <article className="customer-info-panel" id="settings"><h3>Account settings</h3><p>Use your account security settings to manage sign-in protection and keep your credentials private.</p><Link className="customer-inline-link" href="/dashboard/security">Open security settings ↗</Link></article>
            </div>
          </section>
          <p className="customer-footnote">Your account balance changes only after a transaction is verified and recorded. BinX will never ask you to share your password, verification code, M-Pesa PIN or private wallet keys with support.</p>
        </div>
      </div>
      <ExchangeFooter />
    </main>
  );
}
}
