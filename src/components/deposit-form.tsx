"use client";

import { useState } from "react";
import { CreditCard, Smartphone, ArrowRight, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

type Method = "mpesa" | "card";
type DepositResult = {
  depositIntentId?: string;
  checkoutRequestId?: string | null;
  status?: string;
  message?: string;
  error?: string;
};

function normalizeKenyanPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

export function DepositForm() {
  const [method, setMethod] = useState<Method>("mpesa");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DepositResult | null>(null);
  const [error, setError] = useState("");

  const amountKes = Number(amount);
  const validAmount = Number.isSafeInteger(amountKes) && amountKes >= 1 && amountKes <= 150000;
  const validPhone = Boolean(normalizeKenyanPhone(phone));

  async function submitDeposit() {
    if (!validAmount || !validPhone || busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/deposits/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          phoneNumber: normalizeKenyanPhone(phone),
          amountKes,
          idempotencyKey: crypto.randomUUID()
        })
      });
      const payload = await response.json() as DepositResult;
      if (!response.ok) throw new Error(payload.error || "The M-Pesa request could not be started.");
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The deposit service is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="market-card" style={{ marginTop: 20, maxWidth: 680 }}>
      <div className="market-head">
        <div><strong>Add funds</strong><br /><small>Choose how you would like to deposit</small></div>
        <span className="pill">DEPOSIT</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, paddingTop: 18 }}>
        <button type="button" className={method === "mpesa" ? "btn btn-primary" : "outline-action"} onClick={() => { setMethod("mpesa"); setResult(null); setError(""); }}>
          <Smartphone size={16} /> M-Pesa
        </button>
        <button type="button" className={method === "card" ? "btn btn-primary" : "outline-action"} onClick={() => { setMethod("card"); setResult(null); setError(""); }}>
          <CreditCard size={16} /> Bank card
        </button>
      </div>
      {method === "mpesa" ? (
        <div style={{ display: "grid", gap: 12, paddingTop: 18 }}>
          <label style={labelStyle}>Deposit amount (KES)
            <input value={amount} onChange={e => { setAmount(e.target.value.replace(/[^0-9]/g, "")); setResult(null); setError(""); }} inputMode="numeric" placeholder="e.g. 1,000" style={fieldStyle} />
          </label>
          <label style={labelStyle}>M-Pesa phone number
            <input value={phone} onChange={e => { setPhone(e.target.value.replace(/[^0-9+ ]/g, "").slice(0, 16)); setResult(null); setError(""); }} inputMode="tel" placeholder="07XX XXX XXX or 2547XX XXX XXX" style={fieldStyle} />
          </label>
          <button type="button" className="btn btn-primary" disabled={!validAmount || !validPhone || busy} onClick={submitDeposit}>
            {busy ? <><Loader2 size={15} className="animate-spin" /> Sending request…</> : <>Request M-Pesa prompt <ArrowRight size={15} /></>}
          </button>
          {error && <div role="alert" style={noticeStyle}><AlertCircle size={17} /><div><strong>Request not completed</strong><p>{error}</p><p>No wallet balance has been credited.</p></div></div>}
          {result && <div role="status" style={reviewStyle}><CheckCircle2 size={17} /><div>
            <strong>{result.status === "submitted" ? "M-Pesa prompt requested" : "Deposit request recorded"}</strong>
            <p>{result.message || "Your deposit request has been recorded."}</p>
            <p>Wallet credit is pending verified confirmation from Safaricom. Do not make another deposit request while this one is pending.</p>
            {result.depositIntentId && <small>Reference: {result.depositIntentId}</small>}
          </div></div>}
          <small style={copyStyle}>Only approve the prompt on your own phone after checking the amount and merchant details. Your wallet is credited only after provider verification.</small>
        </div>
      ) : (
        <div style={{ paddingTop: 18 }}>
          <strong>Card deposits</strong>
          <p style={copyStyle}>Card payments will appear here after BinX connects an approved card acquirer and completes payment-security checks. We will not ask you to enter card details before that is ready.</p>
          <span className="pill">NOT AVAILABLE YET</span>
        </div>
      )}
    </section>
  );
}

const labelStyle = { fontSize: 12, color: "var(--muted)" };
const fieldStyle = { display: "block", marginTop: 7, background: "#090a0b", border: "1px solid #34393d", borderRadius: 8, padding: 12, color: "#f4f5f2", width: "100%" };
const copyStyle = { fontSize: 12, color: "var(--muted)", lineHeight: 1.6 };
const reviewStyle = { display: "flex", gap: 10, alignItems: "flex-start", padding: 14, border: "1px solid var(--line)", borderRadius: 10, fontSize: 12, color: "var(--green)" };
const noticeStyle = { display: "flex", gap: 10, alignItems: "flex-start", padding: 14, border: "1px solid #8b4545", borderRadius: 10, fontSize: 12, color: "#f0a0a0" };
