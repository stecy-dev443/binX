import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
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
    <main className="customer-dashboard">
      <header className="customer-topbar">
        <Link className="customer-brand" href="/"><span className="customer-brand-mark">B</span>binX</Link>
        <nav className="customer-top-actions" aria-label="Account navigation">
          <Link href="/markets">Explore markets</Link>
          <Link href="/discover#support">Help & support</Link>
          <SignOutButton />
        </nav>
      </header>

      <section className="customer-welcome">
        <div className="customer-hero-card">
          <span className="customer-eyebrow">YOUR BINX ACCOUNT</span>
          <h1>Welcome{firstName === "there" ? " to BinX" : `, ${firstName}`}.</h1>
          <p>Your account is ready. Explore the markets, set up your wallet and complete the next steps as services become available.</p>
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
            <h2>You're off to a good start</h2>
            <p>Your sign-in is active. We'll guide you through identity checks when the secure verification service is ready. You won't need to send documents through chat or email.</p>
          </div>
        </aside>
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
          <div><span className="customer-eyebrow">COMING TO YOUR ACCOUNT</span><h2>Funding & transfers</h2><p>We'll make each service available when it is ready and safe to use.</p></div>
        </div>
        <div className="customer-info-grid">
          <article className="customer-info-panel"><h3>Add funds</h3><p>Deposit methods and supported currencies will appear here when funding is open. You'll always see the payment method, fees and timing before confirming.</p><span className="customer-status-pill">Not available yet</span></article>
          <article className="customer-info-panel"><h3>Withdraw funds</h3><p>Withdrawal options will appear once the required account checks and payout services are ready.</p><span className="customer-status-pill">Not available yet</span></article>
          <article className="customer-info-panel"><h3>Convert currencies</h3><p>When conversion launches, you'll see the exchange rate and any applicable fee before you confirm.</p><span className="customer-status-pill">In preparation</span></article>
          <article className="customer-info-panel"><h3>Identity verification</h3><p>We'll notify you when secure identity verification opens and explain exactly what information is needed and why.</p><span className="customer-status-pill">We'll guide you</span></article>
        </div>
      </section>

      <p className="customer-footnote">Your account balance only changes after a transaction is confirmed and recorded. BinX will never ask you to share your password, verification code or private wallet keys with support.</p>
    </main>
  );
}
