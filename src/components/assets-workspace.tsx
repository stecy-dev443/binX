"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { RefreshCw, Wallet, ShieldCheck, ArrowDownToLine } from "lucide-react";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
import { DepositForm } from "@/components/deposit-form";
import { WithdrawalPanel } from "@/components/withdrawal-panel";
import { CurrencyConverter } from "@/components/currency-converter";

const DISPLAY_CURRENCY_EVENT = "binx:display-currency-change";
const DISPLAY_CURRENCIES = ["KES","USD","EUR","GBP","CAD","AUD","ZAR","UGX","TZS","NGN"];
function getDisplayCurrencySnapshot() {
  if (typeof window === "undefined") return "KES";
  try {
    const saved = window.localStorage.getItem("binx:display-currency");
    return saved && DISPLAY_CURRENCIES.includes(saved) ? saved : "KES";
  } catch { return "KES"; }
}
function subscribeDisplayCurrency(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(DISPLAY_CURRENCY_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DISPLAY_CURRENCY_EVENT, callback);
  };
}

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

async function fetchWalletBalances(): Promise<{ authRequired: boolean; wallets: WalletBalance[] }> {
  const response = await fetch("/api/wallets", { cache: "no-store" });
  const result = await response.json();
  if (response.status === 401) return { authRequired: true, wallets: [] };
  if (!response.ok) throw new Error(result.error ?? "Wallet balances could not be loaded.");
  return { authRequired: false, wallets: Array.isArray(result.wallets) ? result.wallets : [] };
}

export function AssetsWorkspace() {
  const [wallets, setWallets] = useState<WalletBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState("");
  const displayCurrency = useSyncExternalStore(subscribeDisplayCurrency, getDisplayCurrencySnapshot, () => "KES");
  const [convertedBalances, setConvertedBalances] = useState<Record<string, number>>({});
  const [conversionLoading, setConversionLoading] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);

  const loadWallets = useCallback(async () => {
    try {
      const result = await fetchWalletBalances();
      setAuthRequired(result.authRequired);
      setWallets(result.wallets);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Wallet service is temporarily unavailable.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchWalletBalances().then(result => {
      if (active) {
        setAuthRequired(result.authRequired);
        setWallets(result.wallets);
      }
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Wallet service is temporarily unavailable.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!wallets.length) return () => { active = false; };
    Promise.all(wallets.map(async wallet => {
      if (wallet.currency_code === displayCurrency) {
        return [wallet.wallet_account_id, Number(wallet.posted_balance_minor) / (10 ** wallet.minor_unit)] as const;
      }
      try {
        const response = await fetch("/api/rates?base=" + wallet.currency_code + "&quote=" + displayCurrency, { cache: "no-store" });
        if (!response.ok) return [wallet.wallet_account_id, null] as const;
        const rate = await response.json() as { rate: string };
        const amount = Number(wallet.posted_balance_minor) / (10 ** wallet.minor_unit);
        const converted = amount * Number(rate.rate);
        return [wallet.wallet_account_id, Number.isFinite(converted) ? converted : null] as const;
      } catch { return [wallet.wallet_account_id, null] as const; }
    })).then(entries => {
      if (active) setConvertedBalances(Object.fromEntries(entries.filter((entry): entry is readonly [string, number] => entry[1] !== null)));
    }).finally(() => { if (active) setConversionLoading(false); });
    return () => { active = false; };
  }, [wallets, displayCurrency]);

  const displayMoney = (amount: number) => new Intl.NumberFormat(undefined, {
    style: "currency", currency: displayCurrency, maximumFractionDigits: 2
  }).format(amount);

  return <div className="assets-workspace">
    <section className="asset-account-panel">
      <div className="asset-account-heading">
        <div><span className="ex-eyebrow">YOUR BINX WALLET</span><h2>Account balances</h2><p>Your available assets.</p><label className="asset-display-currency">Display currency <select value={displayCurrency} onChange={event => {try{window.localStorage.setItem("binx:display-currency",event.target.value);window.dispatchEvent(new Event(DISPLAY_CURRENCY_EVENT));if(wallets.length)setConversionLoading(true);}catch{}}}><option>KES</option><option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option><option>AUD</option><option>ZAR</option><option>UGX</option><option>TZS</option><option>NGN</option></select></label></div>
        <button type="button" className="outline-action" onClick={() => {setRefreshing(true);setError("");void loadWallets();}} disabled={loading || refreshing}><RefreshCw size={15} className={refreshing ? "chart-spin" : ""}/>{refreshing ? "Refreshing…" : "Refresh balances"}</button>
      </div>
      {authRequired ? <div className="asset-empty-state"><Wallet size={25}/><strong>Sign in to access your assets</strong><p>Your balances, deposits and withdrawals are private to your account.</p><Link href="/auth" className="primary-action">Sign in securely <ArrowDownToLine size={15}/></Link></div>
      : loading ? <div className="asset-empty-state"><RefreshCw size={20} className="chart-spin"/><span>Loading your ledger balances…</span></div>
      : error ? <div className="asset-error-state" role="alert"><strong>Wallet unavailable</strong><p>{error}</p><button type="button" className="outline-action" onClick={() => {setRefreshing(true);setError("");void loadWallets(true);}}>Try again</button></div>
      : wallets.length === 0 ? <div className="asset-empty-state"><Wallet size={25}/><strong>No wallets opened yet</strong><p>Open a currency wallet below. Creating a wallet does not create a balance or move funds.</p></div>
      : <div className="asset-balance-grid">{wallets.map(wallet => <article className="asset-balance-card" key={wallet.wallet_account_id}>
          <div className="asset-balance-top"><span className="asset-currency-mark">{wallet.currency_code.slice(0,1)}</span><span className="pill">{wallet.status.toUpperCase()}</span></div>
          <strong>{wallet.currency_code}</strong><small>{wallet.currency_name}</small>
          <div className="asset-balance-value">{convertedBalances[wallet.wallet_account_id] !== undefined ? displayMoney(convertedBalances[wallet.wallet_account_id]) : formatMinorUnits(BigInt(wallet.posted_balance_minor), wallet.minor_unit) + " " + wallet.currency_code}</div><small className="asset-native-balance">Ledger balance: {formatMinorUnits(BigInt(wallet.posted_balance_minor), wallet.minor_unit)} {wallet.currency_code}</small>
          <div className="asset-balance-meta"><span>Available</span><strong>{formatMinorUnits(BigInt(wallet.available_minor), wallet.minor_unit)} {wallet.currency_code}</strong></div>
          <div className="asset-balance-meta"><span>Reserved</span><strong>{formatMinorUnits(BigInt(wallet.reserved_minor), wallet.minor_unit)} {wallet.currency_code}</strong></div>
        </article>)}</div>}
      {!authRequired && <><p className="asset-safety-note">{conversionLoading ? "Updating display-currency estimates…" : "Converted values are indicative estimates using reference exchange rates. Your actual ledger balances remain in their original wallet currencies."}</p><div className="asset-open-wallet"><div><strong>Open another currency wallet</strong><small>Available account currencies</small></div><OpenWalletForm onSuccess={() => {setRefreshing(true);void loadWallets(true);}}/></div></>}
    </section>

    <section className="asset-funding-section" id="deposit">
      <div className="asset-section-heading"><div><span className="ex-eyebrow">ADD FUNDS</span><h2>Deposit</h2><p>Choose M-Pesa or bank card.</p></div><span className="pill">DEPOSIT</span></div>
      {authRequired ? <div className="asset-action-notice"><ShieldCheck size={18}/><span>Sign in to access deposits.</span><Link href="/auth">Sign in</Link></div>
      : <><button type="button" className="primary-action" onClick={()=>setDepositOpen(v=>!v)}><ArrowDownToLine size={16}/>{depositOpen?"Close deposit":"Deposit funds"}</button>{depositOpen&&<DepositForm/>}</>}
    </section>

    <section className="asset-funding-section" id="withdraw">
      <div className="asset-section-heading"><div><span className="ex-eyebrow">MOVE FUNDS OUT</span><h2>Withdraw</h2><p>Follow the withdrawal steps.</p></div><span className="pill">WITHDRAW</span></div>
      {authRequired ? <div className="asset-action-notice"><span>Sign in to view withdrawal options.</span><Link href="/auth">Sign in</Link></div>
      : <WithdrawalPanel wallets={wallets.map(wallet => ({ wallet_account_id: wallet.wallet_account_id, currency_code: wallet.currency_code, minor_unit: wallet.minor_unit }))}/>}
    </section>

    <section className="asset-funding-section" id="convert">
      <div className="asset-section-heading"><div><span className="ex-eyebrow">CURRENCY TOOLS</span><h2>Convert</h2><p>Check indicative exchange-rate equivalents before any future transfer.</p></div><span className="pill">REFERENCE ONLY</span></div>
      <CurrencyConverter/>
      <p className="asset-safety-note">The converter does not move customer funds. Actual conversions will require an approved quote provider, disclosed fees and a ledger-backed transaction workflow.</p>
    </section>
  </div>;
}
