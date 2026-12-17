"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpFromLine, CheckCircle2, Clock3, CreditCard, Loader2, Smartphone, AlertCircle, ShieldCheck } from "lucide-react";
import { formatMinorUnits } from "@/lib/finance/money";

type Wallet = { wallet_account_id: string; currency_code: string; minor_unit: number };
type Withdrawal = { id: string; currency_code: string; minor_unit: number; amount_minor: string; fee_minor: string; status: string; created_at: string; provider_reference: string | null; review_reason: string | null; };
type WithdrawalFee = { enabled: boolean; feeMinor: string };

export function WithdrawalPanel({ wallets }: { wallets: Wallet[] }) {
  const kesWallet = wallets.find(wallet => wallet.currency_code === "KES");
  const [method, setMethod] = useState<"mpesa" | "bank">("mpesa");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [items, setItems] = useState<Withdrawal[]>([]);
  const [fee, setFee] = useState<WithdrawalFee>({ enabled: false, feeMinor: "0" });

  async function loadHistory() {
    try {
      const response = await fetch("/api/withdrawals", { cache: "no-store" });
      if (response.ok) {
        const result = await response.json();
        setItems(result.withdrawals ?? []);
        setFee(result.fee ?? { enabled: false, feeMinor: "0" });
      }
    } catch {}
  }
  useEffect(() => { void loadHistory(); }, []);

  async function submit() {
    const digits = phone.replace(/\D/g, "");
    const normalized = /^0[17]\d{8}$/.test(digits) ? "254" + digits.slice(1) : digits;
    const amountNumber = Number(amount);
    if (!kesWallet) { setError(true); setMessage("Your KES wallet is being prepared. Refresh your assets and try again."); return; }
    if (!Number.isFinite(amountNumber) || amountNumber <= 0 || !/^254(?:7|1)\d{8}$/.test(normalized)) { setError(true); setMessage("Enter a valid amount and Kenyan M-Pesa number."); return; }
    setBusy(true); setError(false); setMessage("");
    try {
      const response = await fetch("/api/withdrawals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ walletAccountId: kesWallet.wallet_account_id, amount, destinationPhone: normalized, idempotencyKey: crypto.randomUUID() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Withdrawal request failed.");
      setMessage(result.message ?? "Withdrawal request status: " + result.status + ".");
      setAmount(""); await loadHistory();
    } catch (cause) { setError(true); setMessage(cause instanceof Error ? cause.message : "Withdrawal request failed."); }
    finally { setBusy(false); }
  }

  return <section className="bx-withdraw">
    <div className="bx-withdraw-methods">
      <button type="button" className={method === "mpesa" ? "selected" : ""} onClick={() => setMethod("mpesa")}><Smartphone size={18}/><span><b>M-Pesa</b><small>Withdraw to mobile money</small></span><i>Selected</i></button>
      <button type="button" className={method === "bank" ? "selected" : "disabled"} onClick={() => setMethod("bank")}><CreditCard size={18}/><span><b>Bank account</b><small>Bank payout integration pending</small></span><i>Coming soon</i></button>
    </div>
    {method === "mpesa" ? <div className="bx-withdraw-form">
      <div className="bx-withdraw-intro"><span><ArrowUpFromLine size={17}/></span><div><b>Withdraw to M-Pesa</b><small>Funds are checked and reserved before administrator review.</small></div></div>
      {!fee.enabled && <div className="bx-withdraw-empty">KES withdrawals are temporarily paused while the Admin configures and enables the withdrawal fee schedule. Your balance is safe; no funds will be reserved.</div>}
      {!kesWallet ? <div className="bx-withdraw-empty">Your KES wallet will be created automatically when your assets load.</div> : <>
        <label>Amount to withdraw <div className="bx-field"><b>KES</b><input value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g,""))} inputMode="decimal" placeholder="0.00"/></div></label>
        <label>Recipient M-Pesa number <div className="bx-field"><span>🇰🇪 +254</span><input value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9+ ]/g,"").slice(0,16))} inputMode="tel" placeholder="7XX XXX XXX"/></div></label>
        {fee.enabled && <div className="bx-withdraw-note">Current withdrawal fee: {formatMinorUnits(BigInt(fee.feeMinor), 2)} KES</div>}
        <button type="button" className="bx-withdraw-submit" disabled={busy || !fee.enabled || !amount || !phone} onClick={submit}>{busy ? <><Loader2 size={16} className="animate-spin"/> Sending request…</> : <>Request withdrawal <ArrowRight size={16}/></>}</button>
      </>}
      <div className="bx-withdraw-note"><ShieldCheck size={16}/><span>Withdrawal requests are checked against your available wallet balance. A request is not a payout; funds are sent only after the required approval and payout verification.</span></div>
      {message && <div className={"bx-withdraw-state " + (error ? "error" : "success")} role="status">{error ? <AlertCircle size={17}/> : <CheckCircle2 size={17}/>}<span>{message}</span></div>}
    </div> : <div className="bx-bank-soon"><CreditCard size={24}/><b>Bank withdrawals are coming soon</b><p>Bank payout support will be enabled after the provider and settlement workflow are verified.</p></div>}
    <div className="bx-history"><div className="bx-history-head"><b>Recent withdrawals</b><button type="button" onClick={() => void loadHistory()}>Refresh</button></div>
      {items.length === 0 ? <p>No withdrawal requests yet.</p> : items.map(item => <div className="bx-history-row" key={item.id}><div><b>{item.currency_code} {formatMinorUnits(BigInt(item.amount_minor),item.minor_unit)}</b><small>{new Date(item.created_at).toLocaleString()}</small></div><span className={"bx-status " + item.status}>{item.status.replaceAll("_"," ")}</span></div>)}
    </div>
    <style jsx>{`
      .bx-withdraw{margin-top:17px;padding:18px;border:1px solid #303d44;border-radius:14px;background:#10171b;color:#eaf0ed}
      .bx-withdraw-methods{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bx-withdraw-methods button{display:flex;align-items:center;gap:10px;text-align:left;padding:12px;border:1px solid #34434a;border-radius:11px;background:#151e23;color:#c8d4ce}.bx-withdraw-methods button.selected{border-color:var(--yellow,#f0b90b);background:rgba(240,185,11,.09);color:#e9fff3}.bx-withdraw-methods button.disabled{opacity:.72}.bx-withdraw-methods span{display:grid;gap:3px;min-width:0}.bx-withdraw-methods b{font-size:12px}.bx-withdraw-methods small{font-size:9px;color:#92a19a}.bx-withdraw-methods i{font-style:normal;font-size:8px;color:#9db4a8;margin-left:auto;white-space:nowrap}
      .bx-withdraw-form{display:grid;gap:14px;margin-top:20px}.bx-withdraw-intro{display:flex;align-items:center;gap:10px}.bx-withdraw-intro>span{width:29px;height:29px;display:grid;place-items:center;border-radius:9px;background:rgba(240,185,11,.14);color:var(--yellow,#f0b90b)}.bx-withdraw-intro div{display:grid;gap:3px}.bx-withdraw-intro b{font-size:13px}.bx-withdraw-intro small{font-size:10px;color:#91a099}
      .bx-withdraw-form label{display:grid;gap:7px;font-size:11px;color:#b9c6c0;font-weight:650}.bx-field{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 13px;border:1px solid #35444a;border-radius:9px;background:#0c1216}.bx-field:focus-within{border-color:var(--yellow,#f0b90b);box-shadow:0 0 0 2px rgba(240,185,11,.12)}.bx-field b,.bx-field span{font-size:11px;color:var(--yellow,#f0b90b);white-space:nowrap}.bx-field input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#f2f7f3;font-size:13px}.bx-field input::placeholder{color:#65736e}
      .bx-withdraw-submit{height:47px;display:flex;align-items:center;justify-content:center;gap:9px;border:0;border-radius:9px;background:linear-gradient(100deg,#c99700,#f0b90b);color:white;font-size:12px;font-weight:800}.bx-withdraw-submit:disabled{opacity:.45;cursor:not-allowed}
      .bx-withdraw-note{display:flex;gap:8px;color:#8fa69a;font-size:9px;line-height:1.6}.bx-withdraw-note svg{flex:none;color:var(--yellow,#f0b90b)}.bx-withdraw-state{display:flex;align-items:flex-start;gap:8px;padding:12px;border-radius:9px;font-size:10px;line-height:1.6}.bx-withdraw-state.error{background:#351f20;color:#f2b6b6;border:1px solid #784345}.bx-withdraw-state.success{background:#153629;color:#a7ebc4;border:1px solid #397d5b}.bx-withdraw-empty{padding:14px;border-radius:9px;background:#352d19;color:#e8d39b;font-size:11px}
      .bx-history{margin-top:20px;padding-top:15px;border-top:1px solid #ffffff16}.bx-history-head{display:flex;justify-content:space-between;align-items:center}.bx-history-head b{font-size:12px}.bx-history-head button{background:transparent;border:1px solid #34434a;border-radius:7px;padding:6px 9px;color:#b7c8bf;font-size:10px}.bx-history>p{font-size:10px;color:#8f9b95}.bx-history-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #ffffff0d}.bx-history-row>div{display:grid;gap:4px}.bx-history-row b{font-size:11px}.bx-history-row small{font-size:9px;color:#8e9a94}.bx-status{font-size:9px;text-transform:capitalize;border-radius:20px;padding:5px 8px;background:#ffffff12;color:#c4d1ca}.bx-status.paid,.bx-status.approved{background:#173a2b;color:#9ee0ba}.bx-status.rejected,.bx-status.failed{background:#402426;color:#eaa6a6}
      .bx-bank-soon{display:grid;justify-items:center;text-align:center;gap:9px;padding:28px 12px;color:#aab9b1}.bx-bank-soon b{font-size:13px;color:#e8efeb}.bx-bank-soon p{max-width:330px;margin:0;font-size:10px;line-height:1.6}
      @media(max-width:430px){.bx-withdraw{padding:13px}.bx-withdraw-methods{grid-template-columns:1fr}.bx-withdraw-methods i{font-size:8px}}
    `}</style>
  </section>;
}
