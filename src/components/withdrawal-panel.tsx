"use client";

import { useEffect, useState } from "react";
import { ArrowUpFromLine } from "lucide-react";
import { formatMinorUnits } from "@/lib/finance/money";

type Wallet = { wallet_account_id: string; currency_code: string; minor_unit: number };
type WithdrawalFee = { enabled: boolean; feeMinor: string };
type Withdrawal = {
  id: string;
  currency_code: string;
  minor_unit: number;
  amount_minor: string;
  fee_minor: string;
  status: string;
  created_at: string;
  provider_reference: string | null;
  review_reason: string | null;
};

const fieldStyle = {display:"block",marginTop:7,background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:12,color:"#f4f5f2",width:"100%"};

export function WithdrawalPanel({ wallets }: { wallets: Wallet[] }) {
  const kesWallet = wallets.find(wallet => wallet.currency_code === "KES");
  const [expanded, setExpanded] = useState(false);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("2547");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<Withdrawal[]>([]);
  const [fee, setFee] = useState<WithdrawalFee>({ enabled: false, feeMinor: "0" });
  const [feeAvailable, setFeeAvailable] = useState(false);
  const [kycApproved, setKycApproved] = useState<boolean | null>(null);
  const [kycLoading, setKycLoading] = useState(false);

  async function loadHistory() {
    setFeeAvailable(false);
    try {
      const response = await fetch("/api/withdrawals", { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json();
      setItems(result.withdrawals ?? []);
      setFee(result.fee ?? { enabled: false, feeMinor: "0" });
      setFeeAvailable(Boolean(result.fee && typeof result.fee.enabled === "boolean"));
    } catch { /* Keep last known history. */ }
  }

  useEffect(() => {
    if (!expanded) return;
    let active = true;
    async function initialLoad() {
      setKycLoading(true);
      setFeeAvailable(false);
      try {
        const [historyResponse, kycResponse] = await Promise.all([
          fetch("/api/withdrawals", { cache: "no-store" }),
          fetch("/api/kyc", { cache: "no-store" })
        ]);
        if (historyResponse.ok) {
          const history = await historyResponse.json();
          if (active) {
            setItems(history.withdrawals ?? []);
            setFee(history.fee ?? { enabled: false, feeMinor: "0" });
            setFeeAvailable(Boolean(history.fee && typeof history.fee.enabled === "boolean"));
          }
        }
        if (kycResponse.ok) {
          const payload = await kycResponse.json();
          const record = payload.case;
          const valid = record?.status === "approved" && (!record.expires_at || new Date(record.expires_at).getTime() > Date.now());
          if (active) setKycApproved(Boolean(valid));
        } else if (active) setKycApproved(false);
      } catch {
        if (active) setKycApproved(false);
      } finally {
        if (active) setKycLoading(false);
      }
    }
    void initialLoad();
    return () => { active = false; };
  }, [expanded]);

  async function submit() {
    if (!kesWallet) { setMessage("Open a KES wallet before requesting an M-Pesa withdrawal."); return; }
    if (!feeAvailable) { setMessage("Withdrawal fee settings could not be verified. Please try again later. No funds have been reserved."); return; }
    if (!fee.enabled) { setMessage("KES withdrawal requests are paused until an administrator enables the fee schedule. No funds have been reserved."); return; }
    const amountNumber = Number(amount);
    if (!Number.isFinite(amountNumber) || amountNumber <= 0 || !/^254(?:7|1)\d{8}$/.test(phone)) {
      setMessage("Enter a valid amount and Kenyan M-Pesa number.");
      return;
    }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAccountId: kesWallet.wallet_account_id,
          amount,
          destinationPhone: phone,
          idempotencyKey: crypto.randomUUID()
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Withdrawal request failed.");
      setMessage(result.message ?? "Withdrawal request status: " + result.status + ".");
      setAmount("");
      await loadHistory();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Withdrawal request failed.");
    } finally { setBusy(false); }
  }

  return <section className="market-card" style={{marginTop:20,maxWidth:720}}>
    <button type="button" className="market-head" style={{width:"100%",border:0,background:"transparent",color:"inherit",textAlign:"left",cursor:"pointer"}} onClick={() => setExpanded(v => !v)} aria-expanded={expanded}><div style={{display:"flex",alignItems:"center",gap:12}}><span className="coin-icon"><ArrowUpFromLine size={19}/></span><div><strong>Withdraw funds</strong><br/><small>Choose a payout method and follow the steps</small></div></div><span className="pill">{expanded ? "CLOSE" : "OPEN"}</span></button>
    {expanded && <div style={{paddingTop:18}}>
    <ol style={{fontSize:12,color:"var(--muted)",lineHeight:1.8,paddingLeft:20}}><li>Choose the amount you want to withdraw.</li><li>Enter your own M-Pesa number.</li><li>Submit the request for account and balance checks.</li><li>BinX reviews the request before any payout is released.</li></ol>
    {kycLoading ? <p className="muted" style={{fontSize:12,marginTop:20}}>Checking identity verification…</p>
    : !kycApproved ? <div className="asset-action-notice" role="status" style={{marginTop:18}}><strong>Identity verification required</strong><p>Withdrawals are available after your identity documents have been reviewed and approved.</p><a className="primary-action" href="/dashboard#verification">Complete identity verification</a></div>
    : <>
      {!kesWallet && <p className="muted" style={{fontSize:12,marginTop:20}}>Open a KES wallet before requesting an M-Pesa withdrawal.</p>}
      {kesWallet && <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,paddingTop:20}}>
        <label style={{fontSize:11,color:"var(--muted)"}}>Amount (KES)
          <input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" style={fieldStyle}/>
        </label>
        <label style={{fontSize:11,color:"var(--muted)"}}>M-Pesa destination
          <input value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,"").slice(0,12))} inputMode="numeric" style={fieldStyle}/>
        </label>
      </div>}
      <button type="button" className="btn btn-primary" disabled={busy || !kycApproved || !kesWallet || !feeAvailable || !fee.enabled} onClick={submit} style={{marginTop:14}}>{busy?"Submitting…":"Request withdrawal"}</button>
    </>}
    {message && <p role="status" style={{fontSize:12,color:"var(--yellow)",lineHeight:1.6,marginTop:14}}>{message}</p>}
    {!feeAvailable ? <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6}}>Withdrawal fee settings could not be verified. Requests remain disabled until the service is available.</p> : fee.enabled ? <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6}}>Current withdrawal fee: KES {formatMinorUnits(BigInt(fee.feeMinor), 2)}. The fee is charged in addition to the amount requested. Approval is not payout confirmation; payout is recorded only after verified settlement.</p> : <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6}}>KES withdrawal requests are paused until an administrator enables the approved fee schedule. No funds will be reserved while it is disabled.</p>}
    <div style={{borderTop:"1px solid var(--line)",paddingTop:15,marginTop:18}}>
      <strong style={{fontSize:13}}>Your withdrawal history</strong>
      {items.length === 0 ? <p className="muted" style={{fontSize:11}}>No withdrawal requests recorded.</p> : items.map(item=><div className="pair" key={item.id}>
        <div><strong style={{fontSize:12}}>{item.currency_code} {formatMinorUnits(BigInt(item.amount_minor),item.minor_unit)}</strong><small>{item.status} · {new Date(item.created_at).toLocaleString()}</small></div>
        <div className="price">{formatMinorUnits(BigInt(item.fee_minor),item.minor_unit)} fee<small>{item.provider_reference ?? "No payout reference"}</small></div>
      </div>)}
    </div></div>}
  </section>;
}