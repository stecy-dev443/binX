"use client";
import {useState} from "react";
import {CreditCard,Smartphone,ArrowRight,CheckCircle2} from "lucide-react";
type Method="mpesa"|"card";
export function DepositForm(){
 const [method,setMethod]=useState<Method>("mpesa"),[amount,setAmount]=useState(""),[phone,setPhone]=useState(""),[review,setReview]=useState(false);
 const validAmount=Number.isFinite(Number(amount))&&Number(amount)>=1;
 const validPhone=/^(?:254(?:7|1)\d{8}|0(?:7|1)\d{8})$/.test(phone.replace(/\s/g,""));
 return <section className="market-card asset-form-card asset-deposit-form">
  <div className="market-head"><div><strong>Add funds</strong><br/><small>Choose how you would like to deposit</small></div><span className="pill">DEPOSIT</span></div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10,paddingTop:18}}>
   <button type="button" className={method==="mpesa"?"asset-method-choice active":"asset-method-choice"} onClick={()=>{setMethod("mpesa");setReview(false);}}><Smartphone size={16}/> M-Pesa</button>
   <button type="button" className={method==="card"?"asset-method-choice active":"asset-method-choice"} onClick={()=>{setMethod("card");setReview(false);}}><CreditCard size={16}/> Bank card</button>
  </div>
  {method==="mpesa"?<div style={{display:"grid",gap:12,paddingTop:18}}>
   <label style={labelStyle}>Deposit amount (KES)<input value={amount} onChange={e=>{setAmount(e.target.value.replace(/[^0-9.]/g,""));setReview(false);}} inputMode="decimal" placeholder="e.g. 1,000" style={fieldStyle}/></label>
   <label style={labelStyle}>M-Pesa phone number<input value={phone} onChange={e=>{setPhone(e.target.value.replace(/[^0-9+]/g,"").slice(0,13));setReview(false);}} inputMode="tel" placeholder="07XX XXX XXX or 2547XX XXX XXX" style={fieldStyle}/></label>
   <button type="button" className="asset-submit-action" disabled={!validAmount||!validPhone} onClick={()=>setReview(true)}>Review deposit <ArrowRight size={15}/></button>
   {review&&<div role="status" style={reviewStyle}><CheckCircle2 size={17}/><div><strong>Deposit details ready</strong><p>KES {Number(amount).toLocaleString("en-KE")} · M-Pesa {phone}. Payment requests are not enabled yet. No prompt has been sent and no funds have moved.</p></div></div>}
  </div>:<div style={{paddingTop:18}}><strong>Card deposits</strong><p style={copyStyle}>Card payments will appear here after BinX connects an approved card acquirer and completes payment-security checks. We will not ask you to enter card details before that is ready.</p><span className="pill">NOT AVAILABLE YET</span></div>}
 </section>;
}
const labelStyle={fontSize:12,color:"var(--muted)"};
const fieldStyle={display:"block",marginTop:7,background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:12,color:"#f4f5f2",width:"100%"};
const copyStyle={fontSize:12,color:"var(--muted)",lineHeight:1.6};
const reviewStyle={display:"flex",gap:10,alignItems:"flex-start",padding:14,border:"1px solid var(--line)",borderRadius:10,fontSize:12,color:"var(--green)"};
