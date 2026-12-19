"use client";

import { useState } from "react";
import { formatMinorUnits } from "@/lib/finance/money";

export type WithdrawalQueueItem = {
  id: string;
  owner_id: string;
  customer_display_name: string | null;
  currency_code: string;
  minor_unit: number;
  amount_minor: string;
  fee_minor: string;
  status: string;
  created_at: string;
  review_reason: string | null;
};

export function AdminWithdrawalQueue({ initialItems }: { initialItems: WithdrawalQueueItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState("");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  async function review(item: WithdrawalQueueItem, decision: "approve" | "reject" | "cancel") {
    if (decision !== "approve" && !reason[item.id]?.trim()) {
      setMessage("Enter a reason before rejecting or cancelling a withdrawal.");
      return;
    }
    setBusyId(item.id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/withdrawals/" + item.id + "/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason: reason[item.id] ?? "" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Review failed.");
      setItems(current => current.filter(row => row.id !== item.id));
      setMessage("Withdrawal " + result.status + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Review failed.");
    } finally {
      setBusyId("");
    }
  }

  if (items.length === 0) return <div className="feature" style={{marginTop:25}}><h3>Queue clear</h3><p>No reserved, approved or processing withdrawals are currently waiting in this queue.</p></div>;

  return <section style={{marginTop:28,display:"grid",gap:14}}>
    {items.map(item=><article className="feature" key={item.id}>
      <div style={{display:"flex",justifyContent:"space-between",gap:15,flexWrap:"wrap"}}>
        <div><span className="eyebrow">{item.currency_code} · {item.status}</span><h3 style={{marginTop:8}}>{item.customer_display_name || "Customer"} </h3><p>{item.id}</p></div>
        <div style={{textAlign:"right"}}><strong style={{fontSize:22}}>{item.currency_code} {formatMinorUnits(BigInt(item.amount_minor),item.minor_unit)}</strong><p>Fee: {formatMinorUnits(BigInt(item.fee_minor),item.minor_unit)} {item.currency_code}</p><p>{new Date(item.created_at).toLocaleString()}</p></div>
      </div>
      {(item.status === "reserved" || item.status === "approved") && <div style={{display:"grid",gap:10,marginTop:12}}>
        <textarea value={reason[item.id] ?? ""} onChange={e=>setReason(current=>({...current,[item.id]:e.target.value}))} placeholder="Review note (required for rejection or cancellation)" rows={2} style={{background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:12,color:"#f4f5f2",resize:"vertical"}}/>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {item.status === "reserved" && <>
            <button className="btn btn-primary" type="button" disabled={busyId===item.id} onClick={()=>review(item,"approve")}>{busyId===item.id?"Processing…":"Approve request"}</button>
            <button className="btn btn-ghost" type="button" disabled={busyId===item.id} onClick={()=>review(item,"reject")}>Reject and release funds</button>
          </>}
          <button className="btn btn-ghost" type="button" disabled={busyId===item.id} onClick={()=>review(item,"cancel")}>Cancel withdrawal</button>
        </div>
      </div>}
      {item.status === "processing" && <p className="muted" style={{fontSize:11}}>Payout processing has started. Cancellation is disabled to avoid conflicting with an external payment.</p>}
    </article>)}
    {message && <p role="status" style={{fontSize:12,color:"var(--yellow)"}}>{message}</p>}
  </section>;
}
