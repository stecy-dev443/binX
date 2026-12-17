"use client";

import { useEffect, useState } from "react";

export function DepositForm() {
  const [phoneNumber, setPhoneNumber] = useState("2547");
  const [amountKes, setAmountKes] = useState("100");
  const [depositId, setDepositId] = useState("");
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!depositId || status === "reconciled" || status === "failed" || status === "expired") return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch("/api/deposits/" + depositId, { cache: "no-store" });
        if (!response.ok) return;
        const result = await response.json();
        if (!active) return;
        setStatus(result.status);
        if (result.status === "reconciled") setMessage("Payment verified and credited to your KES ledger. Receipt: " + result.receiptNumber);
        else if (result.status === "failed") setMessage(result.failureReason ?? "Payment was not completed. No balance was credited.");
      } catch { /* Keep the last known status; never infer payment success. */ }
    };
    void poll();
    const interval = window.setInterval(() => void poll(), 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, [depositId, status]);

  async function submit() {
    const amount = Number(amountKes);
    if (!/^254(?:7|1)\d{8}$/.test(phoneNumber) || !Number.isSafeInteger(amount) || amount < 1) {
      setMessage("Enter a Kenyan mobile number and a whole KES amount.");
      return;
    }
    setBusy(true); setMessage(""); setDepositId(""); setStatus("");
    try {
      const response = await fetch("/api/deposits/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, amountKes: amount, idempotencyKey: crypto.randomUUID() })
      });
      const result = await response.json();
      if (!response.ok && response.status !== 202) {
        if (result.depositIntentId) { setDepositId(result.depositIntentId); setStatus("initiating"); }
        throw new Error(result.error ?? "Deposit request failed.");
      }
      setDepositId(result.depositIntentId ?? "");
      setStatus(result.status ?? "pending");
      setMessage(result.message ?? "Deposit request created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Deposit request failed.");
    } finally { setBusy(false); }
  }

  return <section className="market-card" style={{marginTop:24,maxWidth:650}}>
    <div className="market-head"><div><strong>M-Pesa sandbox deposit</strong><br/><small>KES deposits only · provider verification required</small></div><span className="pill">SANDBOX</span></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,paddingTop:20}}>
      <label style={{fontSize:11,color:"var(--muted)"}}>M-Pesa phone number
        <input value={phoneNumber} onChange={e=>setPhoneNumber(e.target.value.replace(/\D/g,"").slice(0,12))} inputMode="numeric" style={fieldStyle}/>
      </label>
      <label style={{fontSize:11,color:"var(--muted)"}}>Amount (KES, whole shillings)
        <input value={amountKes} onChange={e=>setAmountKes(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" style={fieldStyle}/>
      </label>
    </div>
    <button type="button" className="btn btn-primary" disabled={busy || Boolean(depositId && status !== "reconciled" && status !== "failed" && status !== "expired")} onClick={submit} style={{marginTop:14}}>{busy?"Sending request…":depositId && status !== "reconciled" && status !== "failed" && status !== "expired"?"Deposit already pending":"Send STK Push"}</button>
    {message && <p role="status" style={{fontSize:12,color:"var(--yellow)",lineHeight:1.6,marginTop:14}}>{message}</p>}
    {depositId && <p style={{fontSize:10,color:"var(--muted)",overflowWrap:"anywhere"}}>Deposit reference: {depositId} · Status: {status}</p>}
    <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6,marginBottom:0}}>Sandbox only. An STK prompt or accepted request is not a completed deposit. Your balance changes only after callback correlation, provider status query and balanced ledger posting succeed.</p>
  </section>;
}

const fieldStyle = {display:"block",marginTop:7,background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:12,color:"#f4f5f2",width:"100%"};