"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ShieldCheck, Radio, RefreshCw } from "lucide-react";

type Trade={id:string;symbol:string;side:"buy"|"sell";quantity:string|number;reference_price:string|number;created_at:string};
type Snapshot={balances:Record<string,string|number>;trades:Trade[]};
const fmt=(v:string|number,d=6)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d});
const pct=[25,50,75,100] as const;

export function DemoTradingPanel({symbol,marketPrice,onTrades}:{symbol:string;marketPrice:string|null;onTrades?:(trades:Trade[])=>void}) {
 const [side,setSide]=useState<"buy"|"sell">("buy");
 const [quantity,setQuantity]=useState("0.001");
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [lastSync,setLastSync]=useState<number|null>(null);
 const supported=/^[A-Z0-9]{2,12}USDT$/.test(symbol),base=symbol.replace(/USDT$/,"");
 const balances=snapshot?.balances;
 const available=Number(balances?.[side==="buy"?"USDT":base]??0);
 const quote=Number(marketPrice);
 const maxQuantity=side==="buy"&&quote>0?available/quote:available;
 const qty=Number(quantity);
 const notional=Number.isFinite(qty)&&qty>0&&quote>0?qty*quote:0;

 const refresh=useCallback(async()=>{
  try {
   const r=await fetch("/api/demo-trading",{cache:"no-store"});
   const j=await r.json();
   if(!r.ok)throw new Error(j.error||"Demo account unavailable.");
   setSnapshot(j);setLastSync(Date.now());setMessage("");
  } catch(e) {
   setMessage(e instanceof Error?e.message:"Demo account unavailable.");
  } finally {setLoading(false);}
 },[]);

 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),3000);return()=>window.clearInterval(timer);},[refresh]);
 useEffect(()=>{onTrades?.(snapshot?.trades??[]);},[snapshot?.trades,onTrades]);

 function setPercent(percent:number){
  if(!Number.isFinite(maxQuantity)||maxQuantity<=0)return;
  const amount=maxQuantity*percent/100;
  setQuantity(String(Number(amount.toPrecision(8))));
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(!supported||!Number.isFinite(qty)||qty<=0||busy)return;
  setBusy(true);setMessage("");
  try {
   const r=await fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({symbol,side,quantity:qty})});
   const j=await r.json();
   if(!r.ok)throw new Error(j.error||"Demo order failed.");
   await refresh();
   setMessage((side==="buy"?"BUY":"SELL")+" filled: "+fmt(qty,8)+" "+base+" at the latest public market reference.");
  } catch(e) {setMessage(e instanceof Error?e.message:"Demo order failed.");}
  finally {setBusy(false);}
 }
 const estimated=useMemo(()=>notional.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),[notional]);

 return <section className="terminal-order-entry demo-order-entry">
  <div className="terminal-order-head"><strong>Live demo trading</strong><span className="pill-demo"><Radio size={12}/> LIVE MARKET · VIRTUAL FUNDS</span></div>
  <div className="demo-balance-strip">
   <div><small>Available USDT</small><strong>{balances?fmt(balances.USDT??0,2):loading?"Loading…":"—"}</strong></div>
   <div><small>Available {base}</small><strong>{balances?fmt(balances[base]??0,8):loading?"Loading…":"—"}</strong></div>
   <div><small>Market quote</small><strong>{marketPrice?"$"+fmt(marketPrice,4):"Waiting…"}</strong></div>
  </div>
  <div className="terminal-order-grid"><form className="terminal-order-form" onSubmit={submit}>
   <div className="terminal-side-switch">
    <button type="button" className={side==="buy"?"active buy":""} onClick={()=>setSide("buy")}>Buy / Long</button>
    <button type="button" className={side==="sell"?"active sell":""} onClick={()=>setSide("sell")}>Sell</button>
   </div>
   <label className="terminal-order-field"><span>Execution</span><input value="Market · simulated fill" readOnly/><b>DEMO</b></label>
   <label className="terminal-order-field"><span>Amount</span><input type="number" min="0.00000001" max="1000000" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} required/><b>{base}</b></label>
   <div className="demo-size-row">{pct.map(p=><button type="button" key={p} onClick={()=>setPercent(p)}>{p}%</button>)}</div>
   <div className="terminal-order-total"><span>Available to {side}</span><strong>{fmt(available,8)} {side==="buy"?"USDT":base}</strong></div>
   <div className="terminal-order-total"><span>Estimated order value</span><strong>{marketPrice?"$"+estimated:"Waiting for live quote"}</strong></div>
   <button type="submit" className={"terminal-order-submit "+side} disabled={!supported||!marketPrice||!snapshot||!Number.isFinite(qty)||qty<=0||qty>maxQuantity+1e-10||busy}>
    {busy?"Matching demo order…":side==="buy"?"Buy / Open demo position":"Sell / Close demo position"}
   </button>
   {!supported&&<p className="demo-hint">Choose a supported USDT spot market.</p>}
   {qty>maxQuantity&&maxQuantity>=0&&<p className="demo-hint">Amount exceeds available demo funds or asset balance.</p>}
   {message&&<p className="demo-feedback" role="status">{message}</p>}
  </form><div className="terminal-order-notice demo-notice">
   <ShieldCheck size={18}/><strong>Real-market simulation</strong>
   <p>Live public market quotes drive simulated market fills. Your virtual balances, fills, trade history and mark-to-market positions are kept in your private demo account. No real funds are moved.</p>
   <small><RefreshCw size={11}/> {lastSync?"Account synced "+new Date(lastSync).toLocaleTimeString():"Syncing demo account…"}</small>
  </div></div>
 </section>;
}
