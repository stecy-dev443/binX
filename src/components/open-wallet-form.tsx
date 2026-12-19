"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const currencies = ["KES", "USD", "EUR", "GBP"];

export function OpenWalletForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const [currencyCode, setCurrencyCode] = useState("KES");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function openWallet() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currencyCode })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Wallet could not be opened.");
      setMessage(currencyCode + " wallet is ready.");
      router.refresh();
      onSuccess?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Wallet could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
      <select value={currencyCode} onChange={e=>setCurrencyCode(e.target.value)} aria-label="Currency to open" style={{background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:"11px 12px",color:"#f4f5f2"}}>
        {currencies.map(code=><option key={code} value={code}>{code}</option>)}
      </select>
      <button type="button" className="btn btn-primary" onClick={openWallet} disabled={busy}>{busy?"Opening…":"Open currency wallet"}</button>
      {message && <span role="status" style={{fontSize:11,color:"var(--yellow)"}}>{message}</span>}
    </div>
  );
}