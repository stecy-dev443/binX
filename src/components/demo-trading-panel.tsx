"use client";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
type Trade = {id:string;symbol:string;side:"buy"|"sell";quantity:string|number;reference_price:string|number;created_at:string};
type Snapshot = {balances:{usdt:string|number;btc:string|number;eth:string|number};trades:Trade[]};
const fmt=(v:string|number,d=6)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d});
export function DemoTradingPanel({symbol,marketPrice,onTrades}:{symbol:string;marketPrice:string|null;onTrades?:(trades:Trade[])=>void}) {
 const [side,setSide]=useState<"buy"|"sell">("buy"),[quantity,setQuantity]=useState("0.001"),[snapshot,setSnapshot]=useState<Snapshot|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const supported=symbol==="BTCUSDT"||symbol==="ETHUSDT";
 const refresh=useCallback(async()=>{
  try{const r=await fetch("/api/demo-trading",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo account unavailable.");setSnapshot(j);}
  catch(e){setMessage(e instanceof Error?e.message:"Demo account unavailable.");}
 },[]);
 useEffect(()=>{
  let active=true;
  void (async()=>{
   try{const r=await fetch("/api/demo-trading",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo account unavailable.");if(active)setSnapshot(j);}
   catch(e){if(active)setMessage(e instanceof Error?e.message:"Demo account unavailable.");}
  })();
  return()=>{active=false;};
 },[]);
 useEffect(()=>{onTrades?.(snapshot?.trades??[]);},[snapshot?.trades,onTrades]);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const qty=Number(quantity);if(!supported||!Number.isFinite(qty)||qty<=0)return;setBusy(true);setMessage("");try{const r=await fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({symbol,side,quantity:qty})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo order failed.");setMessage("Simulated demo fill recorded at the latest public reference quote.");await refresh();}catch(e){setMessage(e instanceof Error?e.message:"Demo order failed.");}finally{setBusy(false);}}
 const b=snapshot?.balances;
 return <section className="terminal-order-entry demo-order-entry">
  <div className="terminal-order-head"><strong>Paper trading</strong><span className="pill-demo">DEMO · Test funds only</span></div>
  <div className="demo-balance-strip"><div><small>Demo USDT</small><strong>{b?fmt(b.usdt,2):"—"}</strong></div><div><small>Demo BTC</small><strong>{b?fmt(b.btc,6):"—"}</strong></div><div><small>Demo ETH</small><strong>{b?fmt(b.eth,6):"—"}</strong></div></div>
  <div className="terminal-order-grid">
   <form className="terminal-order-form" onSubmit={submit}>
    <div className="terminal-side-switch"><button type="button" className={side==="buy"?"active buy":""} onClick={()=>setSide("buy")}>Buy</button><button type="button" className={side==="sell"?"active sell":""} onClick={()=>setSide("sell")}>Sell</button></div>
    <label className="terminal-order-field"><span>Order type</span><input value="Market · simulated" readOnly/><b>DEMO</b></label>
    <label className="terminal-order-field"><span>Amount</span><input type="number" min="0.00000001" max="100" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} required/><b>{symbol.replace("USDT","")}</b></label>
    <div className="terminal-order-total"><span>Reference price</span><strong>{marketPrice?"$"+fmt(marketPrice,4):"Waiting for quote"}</strong></div>
    <button type="submit" className={"terminal-order-submit "+side} disabled={!supported||!marketPrice||busy}>{busy?"Processing demo…":side==="buy"?"Buy in demo":"Sell in demo"}</button>
    {!supported&&<p className="demo-hint">Demo execution is currently enabled for BTC/USDT and ETH/USDT. Other markets remain view-only.</p>}
    {message&&<p className="demo-feedback" role="status">{message}</p>}
   </form>
   <div className="terminal-order-notice demo-notice"><ShieldCheck size={18}/><strong>Demo account</strong><p>Practice orders use test funds and public reference prices. No real money is involved.</p></div>
  </div>
 </section>;
}
