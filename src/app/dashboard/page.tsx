import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
import { AccountIdentityPanel } from "@/components/account-identity-panel";
import { KycSubmissionForm } from "@/components/kyc-submission-form";
import { isKycWorkflowEnabled } from "@/lib/kyc/availability";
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

  const metadataName = typeof user.user_metadata?.display_name === "string" ? user.user_metadata.display_name.trim() : "";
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
          <Link className="customer-sidebar-link" href="/dashboard#security"><span>⚙</span> Account security</Link>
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
          <h1>Welcome{firstName === "there" ? " to BinX" : `, ${firstName}`}.</h1>
          <p>Your account is ready. Explore markets, set up your wallet and complete identity verification when you&apos;re ready.</p>
          <div className="customer-hero-actions">
            <Link className="customer-primary-link" href="/markets">Explore markets</Link>
            <Link className="customer-secondary-link" href="/assets">View my assets</Link>
          </div>
        </div>
        <aside className="customer-status-card">
          <div className="customer-status-top">
            <span className="customer-status-icon" aria-hidden="true">✓</span>
            <span className="customer-status-pill">Account created</span>
          </div>
          <div>
            <h2>You&apos;re off to a good start</h2>
            <p>Identity verification is available below. You can complete it later, but withdrawals and other restricted account actions require approval. Your documents stay inside BinX&apos;s secure review process.</p>
          </div>
        </aside>
      </section>

      <section className="customer-section">
        <AccountIdentityPanel />
      </section>

      <section className="customer-section">
        <div className="customer-section-heading">
          <div><span className="customer-eyebrow">GETTING STARTED</span><h2>Your next steps</h2><p>Everything you need is easy to find, right here.</p></div>
        </div>
        <div className="customer-grid">
          <Link className="customer-action-card" href="/markets"><span className="customer-action-icon">↗</span><strong>Explore markets</strong><span>Browse supported assets and follow market movements.</span></Link>
          <Link className="customer-action-card" href="/trade"><span className="customer-action-icon">⌁</span><strong>Discover trading</strong><span>Explore the trading workspace and available market tools.</span></Link>
          <Link className="customer-action-card" href="/discover#support"><span className="customer-action-icon">?</span><strong>Visit the help centre</strong><span>Find answers and learn how BinX works.</span></Link>
        </div>
      </section>

      <section className="customer-section">
        <div className="customer-section-heading">
          <div><span className="customer-eyebrow">YOUR MONEY</span><h2>Wallet overview</h2><p>Your balances will appear here once you open a wallet.</p></div>
          {!walletUnavailable && wallets.length > 0 && <span className="customer-status-pill">Private to your account</span>}
        </div>
        {walletUnavailable ? (
          <div className="customer-info-panel"><h3>Your wallet is temporarily unavailable</h3><p>Please try again later. Your account and sign-in are not affected.</p></div>
        ) : wallets.length === 0 ? (
          <div className="customer-wallet-panel">
            <div><h3>Set up your first wallet</h3><p>Choose a currency to create your wallet. Opening a wallet does not deposit money or create a balance.</p></div>
            <div className="customer-wallet-form"><OpenWalletForm /></div>
          </div>
        ) : (
          <div className="customer-wallet-list">{wallets.map(wallet => (
            <article className="customer-wallet-card" key={wallet.wallet_account_id}>
              <span className="customer-status-pill">{wallet.status.replace(/_/g, " ")}</span>
              <h3>{wallet.currency_code} · {wallet.currency_name}</h3>
              <small>Available balance</small>
              <div className="customer-wallet-balance">{formatMinorUnits(BigInt(wallet.available_minor), wallet.minor_unit)} {wallet.currency_code}</div>
              <p>Reserved: {formatMinorUnits(BigInt(wallet.reserved_minor), wallet.minor_unit)} {wallet.currency_code}</p>
            </article>
          ))}</div>
        )}
      </section>

      <section className="customer-section">
        <div className="customer-section-heading">
          <div><span className="customer-eyebrow">FUNDING & TRANSFERS</span><h2>Funding & transfers</h2><p>Open Assets to see the funding and transfer methods currently available to your account.</p></div>
        </div>
        <div className="customer-info-grid">
          <article className="customer-info-panel"><h3>Add funds</h3><p>Check Assets for the deposit methods currently available to your account. Review the amount and payment details before approving any prompt.</p><Link className="customer-status-pill" href="/assets#deposit">View deposit options</Link></article>
          <article className="customer-info-panel"><h3>Withdraw funds</h3><p>Check Assets for withdrawal eligibility, fees and the current review process.</p><Link className="customer-status-pill" href="/assets#withdraw">View withdrawal options</Link></article>
          <article className="customer-info-panel"><h3>Convert currencies</h3><p>The Assets converter currently displays indicative reference rates only; it does not move customer funds.</p><Link className="customer-status-pill" href="/assets#exchange">Open converter</Link></article>
          
        </div>
      </section>

      <section className="customer-section" id="verification"><span id="security" /><KycSubmissionForm workflowEnabled={isKycWorkflowEnabled(process.env.BINX_KYC_WORKFLOW_ENABLED)} /></section>

      <p className="customer-footnote">Your account balance only changes after a transaction is confirmed and recorded. BinX will never ask you to share your password, verification code or private wallet keys with support.</p>
        </div>
      </div>
      <ExchangeFooter />
    </main>
  );
}
