"use client";

import { useEffect, useState } from "react";

type Fee = { enabled: boolean; feeMinor: string };

export function AdminWithdrawalFeeSettings() {
  const [feeKes, setFeeKes] = useState("0.00");
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/withdrawal-fees", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load fee settings.");
      const fee = payload.fee as Fee;
      setFeeKes((Number(fee.feeMinor) / 100).toFixed(2));
      setEnabled(Boolean(fee.enabled));
    } catch (cause) {
      setError(true);
      setNotice(cause instanceof Error ? cause.message : "Could not load fee settings.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function save() {
    setBusy(true); setError(false); setNotice("");
    try {
      const response = await fetch("/api/admin/withdrawal-fees", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeKes, enabled })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save fee settings.");
      setNotice(enabled ? "KES withdrawal requests are enabled with the saved fee." : "KES withdrawal requests are paused.");
    } catch (cause) {
      setError(true);
      setNotice(cause instanceof Error ? cause.message : "Could not save fee settings.");
    } finally { setBusy(false); }
  }

  return <section className="fee-card">
    <div><span className="eyebrow">WITHDRAWAL CONFIGURATION</span><h2>M-Pesa withdrawal fee</h2><p>Customers can request KES withdrawals only while this fee schedule is enabled. Approval and verified payout remain separate steps.</p></div>
    <label>Customer fee (KES)<input inputMode="decimal" value={feeKes} onChange={event => setFeeKes(event.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00"/></label>
    <label className="toggle"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)}/> Enable KES withdrawal requests</label>
    <button type="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save withdrawal settings"}</button>
    {notice && <p className={error ? "error" : "notice"} role="status">{notice}</p>}
    <style jsx>{`
      .fee-card{display:grid;gap:14px;padding:20px;border:1px solid #303944;border-radius:14px;background:linear-gradient(145deg,#171b20,#101317);color:#eaecef}
      .eyebrow{font-size:10px;letter-spacing:1.4px;color:#f0b90b;font-weight:800}
      h2{font-size:19px;margin:7px 0}p{font-size:11px;line-height:1.6;color:#9aa4af;margin:0;max-width:680px}
      label{display:grid;gap:7px;font-size:11px;color:#c3cbd2}
      input:not([type=checkbox]){height:43px;max-width:260px;background:#090c0f;border:1px solid #303944;border-radius:8px;color:#fff;padding:0 12px}
      .toggle{display:flex;align-items:center;gap:9px}.toggle input{accent-color:#f0b90b;width:16px;height:16px}
      button{justify-self:start;background:#f0b90b;color:#17191d;border:0;border-radius:8px;padding:11px 15px;font-weight:800;font-size:11px}
      .notice,.error{font-size:11px;color:#f0c85b}.error{color:#f0a3a3}
    `}</style>
  </section>;
}
