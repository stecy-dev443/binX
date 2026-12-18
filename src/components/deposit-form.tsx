"use client";

import { useState } from "react";
import { CreditCard, Smartphone, ArrowRight, CheckCircle2, Loader2, AlertCircle, RefreshCw } from "lucide-react";

type Method = "mpesa" | "card";
type DepositResult = {
  depositIntentId?: string;
  checkoutRequestId?: string | null;
  status?: string;
  message?: string;
  error?: string;
  receiptNumber?: string | null;
  failureReason?: string | null;
};

function normalizeKenyanPhone(value: string): string {
  const digits = value.replace(/\\D/g, "");
  if (/^0[17]\\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\\d{8}$/.test(digits)) return digits;
  return "";
}

function isTerminalDepositStatus(status?: string): boolean {
  return status === "reconciled" || status === "failed" || status === "expired";
}

export function DepositForm() {
  const [method, setMethod] = useState<Method>("mpesa");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [result, setResult] = useState<DepositResult | null>(null);
  const [error, setError] = useState("");
  const [statusError, setStatusError] = useState("");

  const amountKes = Number(amount);
  const validAmount = Number.isSafeInteger(amountKes) && amountKes >= 1 && amountKes <= 150000;
  const validPhone = Boolean(normalizeKenyanPhone(phone));
  const depositPending = Boolean(result?.depositIntentId && !isTerminalDepositStatus(result.status));

  function clearTerminalResult() {
    if (result && isTerminalDepositStatus(result.status)) setResult(null);
    setError("");
    setStatusError("");
  }

  async function submitDeposit() {
    if (!validAmount || !validPhone || busy || depositPending) return;
    setBusy(true);
    setError("");
    setStatusError("");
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
      if (!response.ok) {
        if (payload.depositIntentId) {
          setResult({
            ...payload,
            status: payload.status || "initiating",
            message: payload.error || "The provider accepted or may have accepted this request. Check its status before doing anything else."
          });
          return;
        }
        throw new Error(payload.error || "The M-Pesa request could not be started.");
      }
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The deposit service is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  async function checkDepositStatus() {
    if (!result?.depositIntentId || statusBusy) return;
    setStatusBusy(true);
    setStatusError("");
    try {
      const response = await fetch(`/api/deposits/${encodeURIComponent(result.depositIntentId)}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
      });
      const payload = await response.json() as {
        id?: string;
        status?: string;
        receiptNumber?: string | null;
        failureReason?: string | null;
      } & DepositResult;
      if (!response.ok) throw new Error(payload.error || "The deposit status is temporarily unavailable.");
      let message = "Payment is still awaiting verified confirmation. Do not submit another deposit.";
      if (payload.status === "reconciled") message = "Payment verified and wallet credit recorded.";
      else if (payload.status === "failed") message = payload.failureReason || "The provider rejected this payment. No wallet credit was recorded.";
      else if (payload.status === "expired") message = "This deposit request expired before submission. You can start a new request.";
      else if (payload.status === "initiating") message = "The payment request is still being resolved. Do not submit another deposit; contact support if it remains here.";
      else if (payload.status === "submitted" || payload.status === "confirmed") message = "The provider has the request. Wallet credit is pending verified reconciliation.";
      setResult(previous => ({
        ...previous,
        depositIntentId: payload.id || previous?.depositIntentId,
        status: payload.status || previous?.status,
        receiptNumber: payload.receiptNumber,
        failureReason: payload.failureReason,
        message
      }));
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : "The deposit status is temporarily unavailable.");
    } finally {
      setStatusBusy(false);
    }
  }

  return (
    <section className="market-card" style={{ marginTop: 20, maxWidth: 680 }}>
      <div className="market-head">
        <div><strong>Add funds</strong><br /><small>Choose how you would like to deposit</small></div>
        <span className="pill">DEPOSIT</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, paddingTop: 18 }}>
        <button type="button" className={method === "mpesa" ? "btn btn-primary" : "outline-action"} disabled={depositPending} onClick={() => { setMethod("mpesa"); clearTerminalResult(); }}>
          <Smartphone size={16} /> M-Pesa
        </button>
        <button type="button" className={method === "card" ? "btn btn-primary" : "outline-action"} disabled={depositPending} onClick={() => { setMethod("card"); clearTerminalResult(); }}>
          <CreditCard size={16} /> Bank card
        </button>
      </div>
      {method === "mpesa" ? (
        <div style={{ display: "grid", gap: 12, paddingTop: 18 }}>
          <label style={labelStyle}>Deposit amount (KES)
            <input value={amount} disabled={depositPending} onChange={e => { setAmount(e.target.value.replace(/[^0-9]/g, "")); clearTerminalResult(); }} inputMode="numeric" placeholder="e.g. 1,000" style={fieldStyle} />
          </label>
          <label style={labelStyle}>M-Pesa phone number
            <input value={phone} disabled={depositPending} onChange={e => { setPhone(e.target.value.replace(/[^0-9+ ]/g, "").slice(0, 16)); clearTerminalResult(); }} inputMode="tel" placeholder="07XX XXX XXX or 2547XX XXX XXX" style={fieldStyle} />
          </label>
          <button type="button" className="btn btn-primary" disabled={!validAmount || !validPhone || busy || depositPending} onClick={submitDeposit}>
            {busy ? <><Loader2 size={15} className="animate-spin" /> Sending request…</> : <>Request M-Pesa prompt <ArrowRight size={15} /></>}
          </button>
          {error && <div role="alert" style={noticeStyle}><AlertCircle size={17} /><div><strong>Request not completed</strong><p>{error}</p><p>No wallet balance has been credited.</p></div></div>}
          {result && <div role="status" style={reviewStyle}>
            <CheckCircle2 size={17} />
            <div>
              <strong>{result.status === "reconciled" ? "Deposit successful" : result.status === "failed" || result.status === "expired" ? "Deposit request ended" : result.status === "submitted" ? "M-Pesa prompt requested" : "Deposit request pending"}</strong>
              <p>{result.message || "Your deposit request has been recorded."}</p>
              {depositPending && <p>Do not submit another deposit while this request is pending.</p>}
              {result.receiptNumber && <p> M-Pesa receipt: {result.receiptNumber}</p>}
              {result.depositIntentId && <small>Reference: {result.depositIntentId}</small>}
              {result.depositIntentId && <button type="button" className="outline-action" style={{ marginTop: 10 }} disabled={statusBusy} onClick={checkDepositStatus}>
                {statusBusy ? <><Loader2 size={14} className="animate-spin" /> Checking…</> : <><RefreshCw size={14} /> Check payment status</>}
              </button>}
              {statusError && <p role="alert" style={{ color: "#f0a0a0" }}>{statusError}</p>}
            </div>
          </div>}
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
