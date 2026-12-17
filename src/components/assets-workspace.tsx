"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Wallet, ShieldCheck, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Sparkles, Eye, EyeOff, Coins, Landmark, Smartphone } from "lucide-react";
import { formatMinorUnits } from "@/lib/finance/money";
import { OpenWalletForm } from "@/components/open-wallet-form";
import { DepositForm } from "@/components/deposit-form";
import { WithdrawalPanel } from "@/components/withdrawal-panel";
import { CurrencyConverter } from "@/components/currency-converter";

type WalletBalance = {
  wallet_account_id: string; currency_code: string; currency_name: string; minor_unit: number;
  status: string; posted_balance_minor: string; reserved_minor: string; available_minor: string;
};

export function AssetsWorkspace() {
  const [wallets, setWallets] = useState<WalletBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState("");
  const [displayCurrency, setDisplayCurrency] = useState("KES");
  const [convertedBalances, setConvertedBalances] = useState<Record<string, number>>({});
  const [conversionLoading, setConversionLoading] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  const loadWallets = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/wallets", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { setAuthRequired(true); setWallets([]); return; }
      if (!response.ok) throw new Error(result.error ?? "Wallet balances could not be loaded.");
      setAuthRequired(false);
      setWallets(Array.isArray(result.wallets) ? result.wallets : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Wallet service is temporarily unavailable.");
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { void loadWallets(); }, [loadWallets]);
  useEffect(() => {
    try { const saved = window.localStorage.getItem("binx:display-currency"); if (saved && ["KES","USD","EUR","GBP","CAD","AUD","ZAR","UGX","TZS","NGN"].includes(saved)) setDisplayCurrency(saved); } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    if (!wallets.length) { setConvertedBalances({}); return; }
    setConversionLoading(true);
    Promise.all(wallets.map(async wallet => {
      const amount = Number(wallet.posted_balance_minor) / (10 ** wallet.minor_unit);
      if (wallet.currency_code === displayCurrency) return [wallet.wallet_account_id, amount] as const;
      try {
        const response = await fetch("/api/rates?base=" + wallet.currency_code + "&quote=" + displayCurrency, { cache: "no-store" });
        if (!response.ok) return [wallet.wallet_account_id, null] as const;
        const rate = await response.json() as { rate: string };
        const converted = amount * Number(rate.rate);
        return [wallet.wallet_account_id, Number.isFinite(converted) ? converted : null] as const;
      } catch { return [wallet.wallet_account_id, null] as const; }
    })).then(entries => {
      if (active) setConvertedBalances(Object.fromEntries(entries.filter((entry): entry is readonly [string, number] => entry[1] !== null)));
    }).finally(() => { if (active) setConversionLoading(false); });
    return () => { active = false; };
  }, [wallets, displayCurrency]);

  const displayMoney = (amount: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: displayCurrency, maximumFractionDigits: 2 }).format(amount);
  const totalBalance = useMemo(() => wallets.reduce((sum, wallet) => sum + (convertedBalances[wallet.wallet_account_id] ?? 0), 0), [wallets, convertedBalances]);
  const balanceReady = wallets.length > 0 && wallets.every(wallet => convertedBalances[wallet.wallet_account_id] !== undefined || wallet.currency_code === displayCurrency);
  const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openFunding = (id: "deposit" | "withdraw") => {
    if (id === "deposit") setDepositOpen(true);
    else setWithdrawOpen(true);
    window.requestAnimationFrame(() => jumpTo(id));
  };

  return <div className="assets-workspace bx-wallet">
    {authRequired ? <div className="bx-empty"><Wallet size={28}/><strong>Sign in to access your wallet</strong><p>Your balances and funding activity are private to your account.</p><Link href="/auth" className="primary-action">Sign in securely</Link></div> : <>
      <section className="bx-overview">
        <div className="bx-overview-top"><div><span className="bx-kicker">BINX WALLET · OVERVIEW</span><h2>Total account balance</h2><p>One clear view of your available assets.</p></div><button type="button" className="bx-icon-button" onClick={() => setShowBalance(v => !v)} aria-label={showBalance ? "Hide balance" : "Show balance"}>{showBalance ? <Eye size={18}/> : <EyeOff size={18}/>}</button></div>
        <div className="bx-total-line"><strong>{loading ? "••••••" : showBalance ? (balanceReady ? displayMoney(totalBalance) : "—") : "••••••"}</strong><button type="button" className="bx-refresh" onClick={() => void loadWallets(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? "chart-spin" : ""}/>{refreshing ? "Updating" : "Refresh"}</button></div>
        <div className="bx-total-foot"><span>{displayCurrency} estimated total</span><label>Display in <select value={displayCurrency} onChange={event => {setDisplayCurrency(event.target.value);try{window.localStorage.setItem("binx:display-currency",event.target.value);}catch{}}}><option>KES</option><option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option><option>AUD</option><option>ZAR</option><option>UGX</option><option>TZS</option><option>NGN</option></select></label></div>
        <div className="bx-actions">
          <button type="button" aria-controls="deposit-panel" aria-expanded={depositOpen} onClick={() => openFunding("deposit")}><span className="bx-action-icon bx-green"><ArrowDownToLine size={19}/></span><b>Deposit</b></button>
          <button type="button" aria-controls="withdraw-panel" aria-expanded={withdrawOpen} onClick={() => openFunding("withdraw")}><span className="bx-action-icon bx-blue"><ArrowUpFromLine size={19}/></span><b>Withdraw</b></button>
          <button type="button" onClick={() => jumpTo("exchange")}><span className="bx-action-icon bx-purple"><ArrowLeftRight size={19}/></span><b>Exchange</b></button>
          <button type="button" onClick={() => jumpTo("earn")}><span className="bx-action-icon bx-gold"><Sparkles size={19}/></span><b>Earn</b></button>
        </div>
      </section>

      {error && <div className="bx-error" role="alert"><strong>Wallet update failed</strong><p>{error}</p><button type="button" onClick={() => void loadWallets(true)}>Try again</button></div>}

      <section className="bx-assets-section" id="assets">
        <div className="bx-section-heading"><div><span className="bx-kicker">YOUR HOLDINGS</span><h2>Assets</h2><p>Balances held in each currency wallet.</p></div><span className="bx-count">{wallets.length} {wallets.length === 1 ? "asset" : "assets"}</span></div>
        {loading ? <div className="bx-loading"><RefreshCw className="chart-spin" size={18}/> Loading wallet assets…</div> : wallets.length === 0 ? <div className="bx-empty"><Wallet size={25}/><strong>Your wallet is getting ready</strong><p>Your default KES wallet will appear here automatically. New wallets always start at zero.</p></div> : <div className="bx-asset-list">{wallets.map(wallet => <article className="bx-asset-row" key={wallet.wallet_account_id}><span className="bx-coin">{wallet.currency_code.slice(0,1)}</span><div className="bx-asset-name"><strong>{wallet.currency_name}</strong><small>{wallet.currency_code} · {wallet.status.toLowerCase()}</small></div><div className="bx-asset-value"><strong>{showBalance ? formatMinorUnits(BigInt(wallet.posted_balance_minor), wallet.minor_unit) + " " + wallet.currency_code : "••••••"}</strong><small>Available {showBalance ? formatMinorUnits(BigInt(wallet.available_minor), wallet.minor_unit) : "••••"}</small></div></article>)}</div>}
        <div className="bx-add-currency"><div><strong>Add another asset</strong><small>Open an additional supported currency wallet.</small></div><OpenWalletForm onSuccess={() => void loadWallets(true)}/></div>
      </section>

      <section className="bx-funding-card" id="deposit" aria-label="Deposit funds"><div className="bx-section-heading"><div><span className="bx-kicker">ADD MONEY</span><h2>Deposit</h2><p>Fund your BinX wallet securely.</p></div><span className="bx-method-tag"><Smartphone size={14}/> M-Pesa</span></div>
        <button type="button" id="deposit-panel" className="bx-expand-action" aria-expanded={depositOpen} onClick={() => setDepositOpen(v => !v)}><span><ArrowDownToLine size={17}/> Deposit funds</span><span>{depositOpen ? "Close −" : "Open +"}</span></button>
        {depositOpen && <DepositForm onSettled={() => void loadWallets(true)}/>}
      </section>

      <section className="bx-funding-card" id="withdraw" aria-label="Withdraw funds"><div className="bx-section-heading"><div><span className="bx-kicker">CASH OUT</span><h2>Withdraw</h2><p>Send available funds to your payout destination.</p></div><span className="bx-method-tag"><Landmark size={14}/> Payout</span></div>
        <button type="button" id="withdraw-panel" className="bx-expand-action" aria-expanded={withdrawOpen} onClick={() => setWithdrawOpen(v => !v)}><span><ArrowUpFromLine size={17}/> Withdraw funds</span><span>{withdrawOpen ? "Close −" : "Open +"}</span></button>
        {withdrawOpen && <WithdrawalPanel wallets={wallets.map(wallet => ({ wallet_account_id: wallet.wallet_account_id, currency_code: wallet.currency_code, minor_unit: wallet.minor_unit }))}/>}
      </section>

      <section className="bx-funding-card" id="exchange"><div className="bx-section-heading"><div><span className="bx-kicker">MOVE BETWEEN CURRENCIES</span><h2>Exchange</h2><p>Check indicative currency equivalents.</p></div><span className="bx-method-tag">REFERENCE</span></div><CurrencyConverter/><p className="bx-footnote">The converter is indicative only and does not move funds or execute an exchange.</p></section>
      <section className="bx-funding-card bx-earn-card" id="earn"><div className="bx-section-heading"><div><span className="bx-kicker">GROW YOUR ASSETS</span><h2>Earn</h2><p>Earn products will appear here when a verified, risk-reviewed programme is available.</p></div><Sparkles size={22}/></div><span className="bx-coming-soon">Coming soon · No funds are invested</span></section>
      <p className="bx-footnote">{conversionLoading ? "Updating currency estimates…" : "Converted account totals are indicative estimates. Original wallet balances remain recorded in their own currencies."} Wallet balances update only after verified, posted ledger transactions.</p>
    </>}
    <style jsx global>{`
      .bx-wallet{display:grid;gap:22px;color:var(--text,#eaecef)}
      .bx-overview{padding:25px;border-radius:18px;border:1px solid #2e3942;background:radial-gradient(ellipse at 88% 0%,rgba(240,185,11,.12) 0%,transparent 48%),linear-gradient(135deg,#171a1e,#111519 72%);box-shadow:0 18px 48px #0002}
      .bx-overview-top,.bx-total-line,.bx-total-foot,.bx-section-heading,.bx-add-currency{display:flex;align-items:center;justify-content:space-between;gap:14px}
      .bx-kicker{font-size:10px;letter-spacing:1.6px;font-weight:800;color:var(--yellow,#f0b90b)}
      .bx-overview h2,.bx-section-heading h2{font-size:21px;letter-spacing:-.5px;margin:7px 0 4px}
      .bx-overview p,.bx-section-heading p{font-size:12px;color:#9ba8ae;margin:0;line-height:1.6}
      .bx-icon-button{width:38px;height:38px;border:1px solid #ffffff24;background:#ffffff0b;color:#eaf3ee;border-radius:11px;display:grid;place-items:center}
      .bx-total-line{justify-content:flex-start;flex-wrap:wrap;margin:22px 0 8px}
      .bx-total-line>strong{font-size:clamp(30px,6vw,43px);letter-spacing:-1.4px;font-weight:800}
      .bx-refresh{display:flex;align-items:center;gap:7px;border:1px solid #ffffff24;border-radius:20px;background:#ffffff0b;color:#c6d4ce;padding:8px 11px;font-size:11px}
      .bx-total-foot{font-size:11px;color:#9ba8ae;flex-wrap:wrap}.bx-total-foot select{margin-left:6px;background:#111519;color:#edf5ef;border:1px solid #ffffff25;border-radius:7px;padding:6px}
      .bx-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:24px;padding-top:19px;border-top:1px solid #ffffff1c}
      .bx-actions button{display:flex;flex-direction:column;align-items:center;gap:9px;background:transparent;border:0;color:#eaf0ed;cursor:pointer;font-size:11px}
      .bx-action-icon{width:47px;height:47px;border-radius:15px;display:grid;place-items:center}
      .bx-green{background:rgba(240,185,11,.12);color:var(--yellow,#f0b90b)}.bx-blue{background:rgba(240,185,11,.12);color:var(--yellow,#f0b90b)}.bx-purple{background:rgba(240,185,11,.12);color:var(--yellow,#f0b90b)}.bx-gold{background:rgba(240,185,11,.12);color:var(--yellow,#f0b90b)}
      .bx-assets-section,.bx-funding-card{padding:22px;border-radius:16px;background:var(--panel,#111519);border:1px solid var(--line,#252d33)}
      .bx-count,.bx-method-tag,.bx-coming-soon{font-size:10px;color:#aab7b1;background:#ffffff0b;border:1px solid #ffffff16;border-radius:20px;padding:7px 10px;white-space:nowrap}
      .bx-asset-list{margin-top:17px;display:grid}
      .bx-asset-row{display:flex;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid #ffffff10}
      .bx-coin{width:39px;height:39px;display:grid;place-items:center;border-radius:50%;background:var(--gold-soft,rgba(240,185,11,.11));color:var(--yellow,#f0b90b);font-weight:800}
      .bx-asset-name{display:grid;gap:4px;min-width:0}.bx-asset-name strong{font-size:13px}.bx-asset-name small,.bx-asset-value small,.bx-add-currency small{font-size:10px;color:#8e9aa2}
      .bx-asset-value{margin-left:auto;text-align:right;display:grid;gap:5px}.bx-asset-value strong{font-size:13px;font-variant-numeric:tabular-nums}
      .bx-add-currency{padding-top:17px;flex-wrap:wrap}.bx-add-currency>div{display:grid;gap:4px}.bx-add-currency strong{font-size:12px}
      .bx-funding-card{scroll-margin-top:20px}.bx-method-tag{display:flex;align-items:center;gap:6px}
      .bx-expand-action{margin-top:17px;width:100%;display:flex;justify-content:space-between;align-items:center;padding:14px 15px;border-radius:11px;border:1px solid var(--line,#252d33);background:#171d22;color:#e9f2ed;font-size:12px;cursor:pointer}
      .bx-expand-action span:first-child{display:flex;align-items:center;gap:9px;font-weight:750}.bx-expand-action span:last-child{color:var(--yellow,#f0b90b);font-size:11px}
      .bx-footnote{font-size:10px;line-height:1.6;color:#839099;margin:0}
      .bx-empty,.bx-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:9px;padding:30px 16px;color:#a9b5b0}
      .bx-empty strong{color:#e8efeb;font-size:13px}.bx-empty p{max-width:370px;font-size:11px;line-height:1.6;margin:0;color:#8f9ba2}
      .bx-error{padding:15px;border:1px solid #754c42;background:#38231f;border-radius:12px;color:#f3b4a3;font-size:12px}.bx-error p{margin:5px 0}.bx-error button{color:inherit;background:transparent;border:1px solid currentColor;border-radius:7px;padding:6px 10px}
      .bx-method-tag svg{flex:none}
      @media(max-width:560px){.bx-overview,.bx-assets-section,.bx-funding-card{padding:18px}.bx-actions{gap:4px}.bx-action-icon{width:43px;height:43px}.bx-actions button{font-size:10px}.bx-section-heading{align-items:flex-start}.bx-total-line>strong{font-size:31px}.bx-add-currency{align-items:flex-start;flex-direction:column}}
    `}</style>
  </div>;
}
