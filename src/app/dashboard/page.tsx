import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
import { SignOutButton } from "@/components/sign-out-button";
import { DepositForm } from "@/components/deposit-form";
import { WithdrawalPanel } from "@/components/withdrawal-panel";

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

  let wallets: WalletBalance[] = [];
  let walletError = "";
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("get_wallet_balances", { p_owner_id: user.id });
    if (error) throw error;
    wallets = (data ?? []) as WalletBalance[];
  } catch {
    walletError = "Wallet database is not connected yet. No sample balances are shown.";
  }

  return (
    <main className="shell" style={{paddingTop:42,paddingBottom:70}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16}}>
        <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
        <div style={{display:"flex",alignItems:"center",gap:12}}><span className="pill">DEVELOPMENT PREVIEW</span><SignOutButton /></div>
      </header>
      <section style={{marginTop:56}}>
        <div className="eyebrow">Customer workspace</div>
        <h1 style={{fontSize:42,letterSpacing:-2}}>Welcome to BinX.</h1>
        <p className="hero-copy">Signed in as {user.email}. Your account session is active.</p>
      </section>
      <section id="verification" style={{marginTop:28}}>
        <div className="section-head"><div><div className="eyebrow">ACCOUNT SECURITY</div><h2>Verify your account</h2></div><span className="pill">NOT STARTED</span></div>
        <div className="feature">
          <h3>Complete identity verification</h3>
          <p>National ID verification is part of BinX account onboarding. We are preparing a secure identity check with an approved Kenyan verification provider, including consent, document authenticity checks and a selfie/liveness check where required.</p>
          <p><strong>Current status:</strong> verification is not yet active. Do not send your ID number or upload identity documents until the secure verification flow is enabled.</p>
        </div>
      </section>
      <section style={{marginTop:34}}>
        <div className="section-head"><div><div className="eyebrow">Your accounts</div><h2>Multi-currency wallet</h2></div>{!walletError && <OpenWalletForm />}</div>
        {walletError && <div className="notice">{walletError}</div>}
        {!walletError && wallets.length === 0 && <div className="feature"><h3>No currency wallets yet</h3><p>Open a supported currency wallet to get started. Opening an account does not create a balance or move funds.</p></div>}
        {!walletError && wallets.length > 0 && <div className="feature-grid">{wallets.map(wallet=><article className="feature" key={wallet.wallet_account_id}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div className="feature-icon">{wallet.currency_code.slice(0,1)}</div><span className="pill">{wallet.status.toUpperCase()}</span></div>
          <h3>{wallet.currency_code} · {wallet.currency_name}</h3>
          <p>Ledger balance</p>
          <div style={{fontSize:24,fontWeight:800,margin:"8px 0 14px"}}>{wallet.currency_code} {formatMinorUnits(BigInt(wallet.posted_balance_minor),wallet.minor_unit)}</div>
          <p>Reserved: {formatMinorUnits(BigInt(wallet.reserved_minor),wallet.minor_unit)} {wallet.currency_code}</p>
          <p>Available: <strong style={{color:"var(--yellow)"}}>{formatMinorUnits(BigInt(wallet.available_minor),wallet.minor_unit)} {wallet.currency_code}</strong></p>
        </article>)}</div>}
      </section>
      <section style={{marginTop:40}}>
        <div className="eyebrow">Fund your wallet</div><h2>Deposit with M-Pesa</h2>
        <div className="notice" style={{marginTop:18}}>Sandbox KES deposits only. Funds are credited only after provider verification and ledger reconciliation.</div>
        {!walletError && <DepositForm />}
      </section>
      <section style={{marginTop:40}}>
        <div className="eyebrow">Withdraw funds</div><h2>Request an M-Pesa payout</h2>
        {!walletError && <WithdrawalPanel wallets={wallets.map(wallet=>({wallet_account_id:wallet.wallet_account_id,currency_code:wallet.currency_code,minor_unit:wallet.minor_unit}))} />}
        {walletError && <div className="notice" style={{marginTop:18}}>Withdrawal requests are unavailable until the wallet database is connected.</div>}
      </section>
      <section style={{marginTop:40}}>
        <div className="eyebrow">Currency conversion</div><h2>Move between currencies</h2>
        <div className="notice" style={{marginTop:18}}>The reference converter is available on the homepage. Conversions of customer funds remain disabled until an approved transaction-rate provider, fee schedule and atomic FX ledger workflow are configured.</div>
      </section>
    </main>
  );
}