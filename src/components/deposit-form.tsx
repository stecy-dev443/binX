"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, CreditCard, Loader2, Smartphone, AlertCircle, ShieldCheck } from "lucide-react";

type DepositResult = { depositIntentId?: string; checkoutRequestId?: string | null; status?: string; message?: string; error?: string; failureReason?: string | null; receiptNumber?: string | null; };
type Props = { onSettled?: () => void };

function normalizeKenyanPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

export function DepositForm({ onSettled }: Props) {
  const [method, setMethod] = useState<"mpesa" | "bank">("mpesa");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DepositResult | null>(null);
  const [error, setError] = useState("");
  const amountKes = Number(amount);
  const validAmount = Number.isSafeInteger(amountKes) && amountKes >= 1 && amountKes <= 150000;
  const validPhone = Boolean(normalizeKenyanPhone(phone));
  const completed = ["reconciled", "processed", "completed"].includes(result?.status ?? "");
  const failed = ["failed", "cancelled", "expired"].includes(result?.status ?? "");

  useEffect(() => {
    if (!result?.depositIntentId || completed || failed) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch("/api/deposits/" + result.depositIntentId, { cache: "no-store" });
        if (!response.ok) return;
        const status = await response.json() as DepositResult;
        if (!active) return;
        setResult(current => current ? { ...current, ...status, message: status.status === "reconciled" || status.status === "processed" ? "Payment verified. Your wallet balance has been updated." : current.message } : current);
        if (["reconciled", "processed", "completed"].includes(status.status ?? "")) onSettled?.();
      } catch { /* Keep the pending state visible; the customer can refresh later. */ }
    };
    const timer = window.setInterval(() => { void poll(); }, 4000);
    void poll();
    return () => { active = false; window.clearInterval(timer); };
  }, [result?.depositIntentId, result?.status, completed, failed, onSettled]);

  async function submitDeposit() {
    if (!validAmount || !validPhone || busy) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/deposits/stk-push", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ phoneNumber: normalizeKenyanPhone(phone), amountKes, idempotencyKey: crypto.randomUUID() })
      });
      const payload = await response.json() as DepositResult;
      if (!response.ok) throw new Error(payload.error || "The M-Pesa request could not be started.");
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The deposit service is temporarily unavailable.");
    } finally { setBusy(false); }
  }

  return <section className="bx-flow">
    <div className="bx-flow-methods">
      <button type="button" className={method === "mpesa" ? "selected" : ""} onClick={() => setMethod("mpesa")}><Smartphone size={18}/><span><b>M-Pesa</b><small>Instant STK prompt</small></span><i>{method === "mpesa" ? "Selected" : "Choose"}</i></button>
      <button type="button" className={method === "bank" ? "selected" : "disabled"} onClick={() => setMethod("bank")}><CreditCard size={18}/><span><b>Bank / Card</b><small>Card acquiring setup pending</small></span><i>Coming soon</i></button>
    </div>
    {method === "mpesa" ? <div className="bx-flow-form">
      <div className="bx-form-intro"><span className="bx-step">01</span><div><strong>Enter deposit details</strong><small>We’ll send a secure payment prompt to your phone.</small></div></div>
      <label>Amount to deposit <span>KES</span><div className="bx-input-wrap"><b>KES</b><input value={amount} onChange={e => {setAmount(e.target.value.replace(/[^0-9]/g, ""));setResult(null);setError("");}} inputMode="numeric" placeholder="1,000"/></div></label>
      <label>M-Pesa phone number<div className="bx-input-wrap"><span className="bx-country">🇰🇪 +254</span><input value={phone} onChange={e => {setPhone(e.target.value.replace(/[^0-9+ ]/g, "").slice(0,16));setResult(null);setError("");}} inputMode="tel" placeholder="7XX XXX XXX"/></div></label>
      <button type="button" className="bx-submit" disabled={!validAmount || !validPhone || busy} onClick={submitDeposit}>{busy ? <><Loader2 size={16} className="animate-spin"/> Sending prompt…</> : <>Request M-Pesa prompt <ArrowRight size={16}/></>}</button>
      <div className="bx-secure-note"><ShieldCheck size={16}/><span>Check the amount and merchant name on your phone before entering your M-Pesa PIN. BinX never asks for your PIN.</span></div>
      {error && <div className="bx-state error" role="alert"><AlertCircle size={18}/><div><b>We couldn’t start the deposit</b><p>{error}</p></div></div>}
      {result && <div className={"bx-state " + (completed ? "success" : failed ? "error" : "pending")} role="status">{completed ? <CheckCircle2 size={19}/> : failed ? <AlertCircle size={19}/> : <Clock3 size={19}/>}<div><b>{completed ? "Deposit confirmed" : failed ? "M-Pesa request not completed" : "Waiting for payment confirmation"}</b><p>{completed ? (result.message || "Payment verified. Your wallet balance has been updated.") : failed ? (result.failureReason || result.message || "Safaricom did not complete this payment. No wallet balance was credited.") : (result.message || "Approve the prompt on your phone. This screen will update when Safaricom confirms the payment.")}</p>{result.depositIntentId && <small>Reference · {result.depositIntentId.slice(0,8).toUpperCase()}</small>}{!completed && !failed && <small className="bx-poll-note">Checking for confirmation automatically…</small>}</div></div>}
    </div> : <div className="bx-bank-soon"><CreditCard size={24}/><b>Bank and card deposits are coming soon</b><p>We’ll enable this option when the payment partner and settlement checks are complete.</p></div>}
    <style jsx>{`
      .bx-flow{margin-top:17px;padding:18px;border:1px solid #303d44;border-radius:14px;background:#10171b;color:#eaf0ed}
      .bx-flow-methods{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      .bx-flow-methods button{display:flex;align-items:center;gap:10px;text-align:left;padding:12px;border:1px solid #34434a;border-radius:11px;background:#151e23;color:#c8d4ce;min-width:0}
      .bx-flow-methods button.selected{border-color:var(--yellow,#f0b90b);background:rgba(240,185,11,.09);color:#e9fff3}
      .bx-flow-methods button.disabled{opacity:.72}
      .bx-flow-methods span{display:grid;gap:3px;min-width:0}.bx-flow-methods b{font-size:12px}.bx-flow-methods small{font-size:9px;color:#92a19a}.bx-flow-methods i{font-style:normal;font-size:8px;color:#9db4a8;margin-left:auto;white-space:nowrap}
      .bx-flow-form{display:grid;gap:14px;margin-top:20px}.bx-form-intro{display:flex;gap:10px;align-items:center}.bx-step{width:27px;height:27px;border-radius:9px;background:rgba(240,185,11,.14);color:var(--yellow,#f0b90b);display:grid;place-items:center;font-size:11px;font-weight:800}.bx-form-intro div{display:grid;gap:3px}.bx-form-intro strong{font-size:13px}.bx-form-intro small{font-size:10px;color:#91a099}
      .bx-flow-form label{display:grid;gap:7px;font-size:11px;color:#b9c6c0;font-weight:650}.bx-flow-form label>span{font-size:9px;color:var(--yellow,#f0b90b)}
      .bx-input-wrap{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 13px;border:1px solid #35444a;border-radius:9px;background:#0c1216}.bx-input-wrap:focus-within{border-color:var(--yellow,#f0b90b);box-shadow:0 0 0 2px rgba(240,185,11,.12)}.bx-input-wrap b,.bx-country{font-size:11px;color:var(--yellow,#f0b90b);white-space:nowrap}.bx-input-wrap input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#f2f7f3;font-size:13px}.bx-input-wrap input::placeholder{color:#65736e}
      .bx-submit{height:47px;display:flex;align-items:center;justify-content:center;gap:9px;border:0;border-radius:9px;background:linear-gradient(100deg,#c99700,#f0b90b);color:white;font-size:12px;font-weight:800}.bx-submit:disabled{opacity:.45;cursor:not-allowed}
      .bx-secure-note{display:flex;gap:8px;color:#8fa69a;font-size:9px;line-height:1.6}.bx-secure-note svg{flex:none;color:var(--yellow,#f0b90b)}
      .bx-state{display:flex;gap:10px;padding:13px;border-radius:10px;font-size:11px;line-height:1.6}.bx-state p{margin:3px 0}.bx-state small{display:block;font-size:9px;opacity:.8}.bx-state.success{background:#153629;border:1px solid #397d5b;color:#a7ebc4}.bx-state.pending{background:#352d19;border:1px solid #796532;color:#f0d995}.bx-state.error{background:#351f20;border:1px solid #784345;color:#f2b6b6}.bx-state>svg{flex:none}
      .bx-bank-soon{display:grid;justify-items:center;text-align:center;gap:9px;padding:28px 12px;color:#aab9b1}.bx-bank-soon b{font-size:13px;color:#e8efeb}.bx-bank-soon p{max-width:330px;margin:0;font-size:10px;line-height:1.6}
      @media(max-width:430px){.bx-flow{padding:13px}.bx-flow-methods{grid-template-columns:1fr}.bx-flow-methods i{font-size:8px}}
    `}</style>
  </section>;
}
