"use client";

import { useCallback, useEffect, useState } from "react";

type Fee = { enabled: boolean; feeMinor: string };

export function AdminWithdrawalFeeSettings() {
  const [feeKes, setFeeKes] = useState("0.00");
  const [enabled, setEnabled] = useState(false);
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/withdrawal-fees", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load fee settings.");
      const fee = payload.fee as Fee;
      setFeeKes((Number(fee.feeMinor) / 100).toFixed(2));
      setEnabled(Boolean(fee.enabled));
      setApprovalConfirmed(false);
      setError(false);
      setNotice("");
    } catch (cause) {
      setError(true);
      setNotice(cause instanceof Error ? cause.message : "Could not load fee settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function save() {
    setBusy(true);
    setError(false);
    setNotice("");
    if (enabled && !approvalConfirmed) {
      setError(true);
      setNotice("Confirm that the owner has approved this KES fee schedule before enabling withdrawals.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch("/api/admin/withdrawal-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeKes, enabled, ownerApproved: approvalConfirmed })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save fee settings.");
      const fee = payload.fee as Fee;
      setFeeKes((Number(fee.feeMinor) / 100).toFixed(2));
      setEnabled(Boolean(fee.enabled));
      setApprovalConfirmed(false);
      setNotice(enabled
        ? "KES withdrawal requests are enabled with the saved fee."
        : "KES withdrawal requests are paused.");
    } catch (cause) {
      setError(true);
      setNotice(cause instanceof Error ? cause.message : "Could not save fee settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="fee-card" aria-labelledby="withdrawal-fee-title">
      <div>
        <span className="eyebrow">WITHDRAWAL CONFIGURATION</span>
        <h2 id="withdrawal-fee-title">M-Pesa withdrawal fee</h2>
        <p>Customers can request KES withdrawals only while this fee schedule is enabled. Approval and verified payout remain separate steps.</p>
      </div>
      <label>Customer fee (KES)
        <input inputMode="decimal" value={feeKes} onChange={event => { setFeeKes(event.target.value.replace(/[^0-9.]/g, "")); setApprovalConfirmed(false); }} placeholder="0.00" disabled={loading || busy} />
      </label>
      <label className="toggle">
        <input type="checkbox" checked={enabled} onChange={event => { setEnabled(event.target.checked); setApprovalConfirmed(false); }} disabled={loading || busy} />
        Enable KES withdrawal requests
      </label>
      {enabled && <label className="toggle"><input type="checkbox" checked={approvalConfirmed} onChange={event => setApprovalConfirmed(event.target.checked)} disabled={loading || busy} /> I confirm the business owner has approved this fee schedule.</label>}
      <button type="button" disabled={loading || busy || (enabled && !approvalConfirmed)} onClick={() => void save()}>
        {loading ? "Loading…" : busy ? "Saving…" : "Save withdrawal settings"}
      </button>
      {notice && <p className={error ? "error" : "notice"} role="status">{notice}</p>}
      <style jsx>{`
        .fee-card{display:grid;gap:14px;margin:20px 0;padding:20px;border:1px solid var(--line,#303944);border-radius:14px;background:linear-gradient(145deg,var(--panel,#171b20),#101317);color:var(--text,#eaecef)}
        .eyebrow{font-size:10px;letter-spacing:1.4px;color:var(--yellow,#f0b90b);font-weight:800}
        h2{font-size:19px;margin:7px 0}p{font-size:11px;line-height:1.6;color:var(--muted,#9aa4af);margin:0;max-width:680px}
        label{display:grid;gap:7px;font-size:11px;color:var(--text,#c3cbd2)}
        input:not([type=checkbox]){height:43px;max-width:260px;background:var(--surface,#090c0f);border:1px solid var(--line,#303944);border-radius:8px;color:var(--text,#fff);padding:0 12px}
        .toggle{display:flex;align-items:center;gap:9px}.toggle input{accent-color:var(--yellow,#f0b90b);width:16px;height:16px}
        button{justify-self:start;background:var(--yellow,#f0b90b);color:#17191d;border:0;border-radius:8px;padding:11px 15px;font-weight:800;font-size:11px;cursor:pointer}
        button:disabled{opacity:.55;cursor:not-allowed}
        .notice,.error{font-size:11px;color:var(--yellow,#f0c85b)}.error{color:#f0a3a3}
      `}</style>
    </section>
  );
}
