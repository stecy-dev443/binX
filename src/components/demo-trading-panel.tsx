"use client";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
type Trade={id:string;symbol:string;side:"buy"|"sell";quantity:string|number;reference_price:string|number;created_at:string};
type Snapshot={balances:Record<string,string|number>;trades:Trade[]};
const fmt=(v:string|number,d=6)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d});
export function DemoTradingPanel({symbol,marketPrice,onTrades}:{symbol:string;marketPrice:string|null;onTrades?:(trades:Trade[])=>void}) {
 const [side,setSide]=useState<"buy"|"sell">("buy"),[quantity,setQuantity]=useState("0.001"),[snapshot,setSnapshot]=useState<Snapshot|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const supported=/^[A-Z0-9]{2,12}USDT$/.test(symbol),base=symbol.replace(/USDT$/,"");
 const refresh=useCallback(async()=>{try{const r=await fetch("/api/demo-trading",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo account unavailable.");setSnapshot(j);}catch(e){setMessage(e instanceof Error?e.message:"Demo account unavailable.");}},[]);
 useEffect(()=>{let active=true;void(async()=>{try{const r=await fetch("/api/demo-trading",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo account unavailable.");if(active)setSnapshot(j);}catch(e){if(active)setMessage(e instanceof Error?e.message:"Demo account unavailable.");}})();return()=>{active=false;};},[]);
 useEffect(()=>{onTrades?.(snapshot?.trades??[]);},[snapshot?.trades,onTrades]);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const qty=Number(quantity);if(!supported||!Number.isFinite(qty)||qty<=0)return;setBusy(true);setMessage("");try{const r=await fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({symbol,side,quantity:qty})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo order failed.");setMessage("Demo market fill recorded against the latest public reference price.");await refresh();}catch(e){setMessage(e instanceof Error?e.message:"Demo order failed.");}finally{setBusy(false);}}
 const balances=snapshot?.balances;
 return <section className="terminal-order-entry demo-order-entry">
  <div className="terminal-order-head"><strong>Spot trading</strong><span className="pill-demo">DEMO · Test funds only</span></div>
  <div className="demo-balance-strip"><div><small>Demo USDT</small><strong>{balances?fmt(balances.USDT??0,2):"—"}</strong></div><div><small>Demo {base}</small><strong>{balances?fmt(balances[base]??0,8):"—"}</strong></div><div><small>Other assets</small><strong>{balances?String(Object.keys(balances).filter(k=>k!=="USDT"&&Number(balances[k])>0).length):"—"}</strong></div></div>
  <div className="terminal-order-grid"><form className="terminal-order-form" onSubmit={submit}>
   <div className="terminal-side-switch"><button type="button" className={side==="buy"?"active buy":""} onClick={()=>setSide("buy")}>Buy</button><button type="button" className={side==="sell"?"active sell":""} onClick={()=>setSide("sell")}>Sell</button></div>
   <label className="terminal-order-field"><span>Order type</span><input value="Market · simulated" readOnly/><b>DEMO</b></label>
   <label className="terminal-order-field"><span>Amount</span><input type="number" min="0.00000001" max="1000000" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} required/><b>{base}</b></label>
   <div className="terminal-order-total"><span>Reference price</span><strong>{marketPrice?"$"+fmt(marketPrice,8):"Waiting for quote"}</strong></div>
   <button type="submit" className={"terminal-order-submit "+side} disabled={!supported||!marketPrice||busy}>{busy?"Processing demo…":side==="buy"?"Buy in demo":"Sell in demo"}</button>
   {!supported&&<p className="demo-hint">This pair is not a supported USDT spot market.</p>}{message&&<p className="demo-feedback" role="status">{message}</p>}
  </form><div className="terminal-order-notice demo-notice"><ShieldCheck size={18}/><strong>Demo account</strong><p>Uses test balances and public reference prices. Orders are simulated and never move real funds.</p></div></div>
 </section>;
}
