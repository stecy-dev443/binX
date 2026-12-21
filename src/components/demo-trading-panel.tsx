"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, Radio, RefreshCw, XCircle } from "lucide-react";
import { calculateDemoPnl } from "@/lib/trading/demo-positions";

type Trade = { id:string; symbol:string; side:"buy"|"sell"; quantity:string|number; reference_price:string|number; created_at:string };
export type DemoOrder = { id:string; symbol:string; side:"buy"|"sell"; order_type:"limit"|"stop"; quantity:string|number; trigger_price:string|number; status:"open"|"filled"|"cancelled"; filled_price?:string|number|null; created_at:string };
type Snapshot = { balances:Record<string,string|number>; trades:Trade[]; orders:DemoOrder[] };
const fmt=(v:string|number,d=6)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d});
const pct=[25,50,75,100] as const;

export function DemoTradingPanel({symbol,marketPrice,marketPrices,onTrades,onOrders}:{symbol:string;marketPrice:string|null;marketPrices:Record<string,number>;onTrades?:(trades:Trade[])=>void;onOrders?:(orders:DemoOrder[])=>void}) {
 const [side,setSide]=useState<"buy"|"sell">("buy");
 const [orderType,setOrderType]=useState<"market"|"limit"|"stop">("market");
 const [quantity,setQuantity]=useState("1");
 const [triggerPrice,setTriggerPrice]=useState("");
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [lastSync,setLastSync]=useState<number|null>(null);
 const refreshTask=useRef<Promise<void>|null>(null);
 const refreshAgain=useRef(false);
 const supported=/^[A-Z0-9]{2,12}USDT$/.test(symbol),base=symbol.replace(/USDT$/,"");
 const balances=snapshot?.balances;
 const available=Number(balances?.[side==="buy"?"USDT":base]??0);
 const quote=Number(marketPrice);
 const executionPrice=orderType==="market"?quote:Number(triggerPrice);
 const maxQuantity=side==="buy"&&executionPrice>0?available/executionPrice:available;
 const qty=Number(quantity);
 const notional=Number.isFinite(qty)&&qty>0&&executionPrice>0?qty*executionPrice:0;
 const openOrders=(snapshot?.orders??[]).filter(order=>order.status==="open"&&order.symbol===symbol);
 const accountValue=Object.entries(balances??{}).reduce((sum,[asset,raw])=>{
  const amount=Number(raw);if(!Number.isFinite(amount)||amount<0)return sum;
  if(asset==="USDT")return sum+amount;
  const mark=marketPrices[asset+"USDT"];return sum+(Number.isFinite(mark)&&mark>0?amount*mark:0);
 },0);
 const pnl=calculateDemoPnl(snapshot?.trades??[],marketPrices);
 const money=(value:number)=> (value<0?"-$":"$")+Math.abs(value).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});

 const refresh=useCallback(async()=>{
  if(refreshTask.current) { refreshAgain.current=true; await refreshTask.current; if(refreshAgain.current){refreshAgain.current=false;await refresh();} return; }
  const task=(async()=>{
   try {
    const r=await fetch("/api/demo-trading",{cache:"no-store"});
    let j=await r.json();
    if(!r.ok)throw new Error(j.error||"Demo account unavailable.");
    const symbols=Array.from(new Set([symbol,...(j.orders??[]).filter((order:DemoOrder)=>order.status==="open").map((order:DemoOrder)=>order.symbol)]));
    const results=await Promise.all(symbols.filter(pair=>/^[A-Z0-9]{2,12}USDT$/.test(pair)).map(pair=>fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"process",symbol:pair})})));
    if(results.some(result=>!result.ok)) throw new Error("Pending-order check failed. The last confirmed account snapshot is retained.");
    const latest=await fetch("/api/demo-trading",{cache:"no-store"});
    j=await latest.json();
    if(!latest.ok)throw new Error(j.error||"Demo account unavailable.");
    setSnapshot(j);setLastSync(Date.now());setMessage("");
   } catch(e) {setMessage(e instanceof Error?e.message:"Demo account unavailable.");}
   finally {setLoading(false);}
  })();
  refreshTask.current=task;
  try { await task; } finally { if(refreshTask.current===task) refreshTask.current=null; }
 },[symbol]);
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),5000);return()=>window.clearInterval(timer);},[refresh]);
 useEffect(()=>{onTrades?.(snapshot?.trades??[]);},[snapshot?.trades,onTrades]);
 useEffect(()=>{onOrders?.(snapshot?.orders??[]);},[snapshot?.orders,onOrders]);

 function setPercent(percent:number){if(maxQuantity>0)setQuantity(String(Number((maxQuantity*percent/100).toPrecision(8))));}
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supported||!Number.isFinite(qty)||qty<=0||busy)return;
  if(orderType!=="market"&&(!Number.isFinite(executionPrice)||executionPrice<=0)){setMessage("Enter a valid trigger price.");return;}
  setBusy(true);setMessage("");
  try {
   const pending=orderType!=="market";
   const r=await fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pending?{action:"pending",symbol,side,quantity:qty,orderType,triggerPrice:executionPrice}:{action:"market",symbol,side,quantity:qty})});
   const j=await r.json();if(!r.ok)throw new Error(j.error||"Demo order failed.");
   await refresh();const executed=Number(j.trade?.quantity??j.order?.quantity??qty);setMessage(pending?side.toUpperCase()+" "+orderType+" order placed: "+fmt(executed,8)+" "+base+". Funds reserved.":side.toUpperCase()+" filled exactly "+fmt(executed,8)+" "+base+" at the public market reference.");
  } catch(e) {setMessage(e instanceof Error?e.message:"Demo order failed.");}
  finally {setBusy(false);}
 }
 async function cancel(orderId:string){
  setBusy(true);setMessage("");
  try{
   const r=await fetch("/api/demo-trading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel",orderId})});
   const j=await r.json();if(!r.ok)throw new Error(j.error||"Cancellation failed.");
   await refresh();setMessage("Order cancelled. Reserved demo funds returned to your available balance.");
  }catch(e){setMessage(e instanceof Error?e.message:"Cancellation failed.");}
  finally{setBusy(false);}
 }
 const estimated=useMemo(()=>notional.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),[notional]);

 return <section className="terminal-order-entry demo-order-entry">
  <div className="terminal-order-head"><strong>Demo order ticket</strong><span className="pill-demo"><Radio size={12}/> PUBLIC MARKET · VIRTUAL FUNDS</span></div>
  <div className="demo-account-overview">
   <article className="demo-account-card active"><div><span>DEMO ACCOUNT</span><b className="demo-account-state">SIMULATED</b></div><small>Total account balance · USDT value</small><strong className="demo-account-value">{snapshot?money(accountValue):"Loading…"}</strong><div className="demo-pnl-pair"><span>Realised P&L <b className={pnl.realized>=0?"market-up":"market-down"}>{snapshot?money(pnl.realized):"—"}</b></span><span>Unrealised P&L <b className={pnl.unrealized>=0?"market-up":"market-down"}>{snapshot?money(pnl.unrealized):"—"}</b></span></div><div className="demo-total-pnl"><span>Total trading P&L</span><strong className={pnl.total>=0?"market-up":"market-down"}>{snapshot?money(pnl.total):"—"}</strong></div><small className="demo-pnl-disclaimer">P&amp;L uses recorded demo fills. Starting inventory without a recorded cost basis is excluded.</small></article>
  </div>
  <div className="demo-balance-strip">
   <div><small>Available USDT</small><strong>{balances?fmt(balances.USDT??0,2):loading?"Loading…":"—"}</strong></div>
   <div><small>Available {base}</small><strong>{balances?fmt(balances[base]??0,8):loading?"Loading…":"—"}</strong></div>
   <div><small>Market quote</small><strong>{marketPrice?"$"+fmt(marketPrice,4):"Waiting…"}</strong></div>
  </div>
  <div className="terminal-order-grid"><form className="terminal-order-form" onSubmit={submit}>
   <div className="terminal-side-switch"><button type="button" className={side==="buy"?"active buy":""} onClick={()=>setSide("buy")}>Buy / Long</button><button type="button" className={side==="sell"?"active sell":""} onClick={()=>setSide("sell")}>Sell</button></div>
   <label className="terminal-order-field"><span>Order type</span><select value={orderType} onChange={e=>setOrderType(e.target.value as "market"|"limit"|"stop")}><option value="market">Market</option><option value="limit">Limit</option><option value="stop">Stop trigger</option></select><b>DEMO</b></label>
   {orderType!=="market"&&<label className="terminal-order-field"><span>{orderType==="limit"?"Limit price":"Stop price"}</span><input type="number" min="0.00000001" step="any" value={triggerPrice} onChange={e=>setTriggerPrice(e.target.value)} placeholder="USDT price" required/><b>USDT</b></label>}
   <label className="terminal-order-field"><span>Amount ({base})</span><input type="number" min="0.00000001" max="1000000" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} required/><b>{base}</b></label>
   <div className="demo-size-row">{pct.map(p=><button type="button" key={p} onClick={()=>setPercent(p)}>{p}%</button>)}</div>
   <div className="terminal-order-total"><span>Available to {side}</span><strong>{fmt(available,8)} {side==="buy"?"USDT":base}</strong></div>
   <div className="terminal-order-total"><span>Estimated order value</span><strong>{executionPrice>0?"$"+estimated:"Waiting for price"}</strong></div>
   <button type="submit" className={"terminal-order-submit "+side} disabled={!supported||!marketPrice||!snapshot||!Number.isFinite(qty)||qty<=0||qty>maxQuantity+1e-10||busy||(orderType!=="market"&&(!triggerPrice||executionPrice<=0))}>{busy?"Processing…":orderType==="market"?(side==="buy"?"Buy / Open demo position":"Sell / Close demo position"):"Place "+orderType+" "+side+" order"}</button>
   {!supported&&<p className="demo-hint">Choose a supported USDT spot market.</p>}
   {qty>maxQuantity&&maxQuantity>=0&&<p className="demo-hint">Insufficient demo funds for {fmt(qty,8)} {base}. Maximum currently available: {fmt(maxQuantity,8)} {base}. Amount is measured in {base}, not USDT.</p>}
   {message&&<p className="demo-feedback" role="status">{message}</p>}
  </form><div className="terminal-order-notice demo-notice"><ShieldCheck size={18}/><strong>Real-market simulation</strong><p>Market orders fill at the current public reference. Limit and stop orders stay pending until the public reference reaches their trigger. Funds are reserved and returned on cancellation. No customer wallet or real funds are touched.</p><small><RefreshCw size={11}/> {lastSync?"Account synced "+new Date(lastSync).toLocaleTimeString():"Syncing demo account…"}</small></div></div>
  <div className="demo-pending-orders"><div className="terminal-panel-head"><strong>Open orders · {openOrders.length}</strong><span className="terminal-orders-filter">DEMO</span></div>
   {openOrders.length?openOrders.map(order=><div className="demo-activity-row" key={order.id}><strong>{order.symbol.replace("USDT","")}/USDT</strong><b className={order.side==="buy"?"market-up":"market-down"}>{order.side.toUpperCase()} · {order.order_type.toUpperCase()}</b><span>{fmt(order.quantity,8)}</span><span>{"$"+fmt(order.trigger_price,4)}</span><button type="button" onClick={()=>void cancel(order.id)} disabled={busy} aria-label={"Cancel "+order.id}><XCircle size={15}/> Cancel</button></div>):<div className="orders-empty"><strong>No pending orders</strong><span>Your limit and stop orders will appear here.</span></div>}
  </div>
 </section>;
}
