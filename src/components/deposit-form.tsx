"use client";

import {useState} from "react";
import {CreditCard,Smartphone,ArrowRight,CheckCircle2,Loader2,ShieldCheck,Radio,Wallet,RefreshCw} from "lucide-react";

type Method="mpesa"|"airtel"|"card";
type DepositState={kind:"idle"|"sending"|"pending"|"success"|"failed";message:string;intentId?:string};

export function DepositForm(){
 const [method,setMethod]=useState<Method>("mpesa");
 const [amount,setAmount]=useState("");
 const [phone,setPhone]=useState("");
 const [review,setReview]=useState(false);
 const [state,setState]=useState<DepositState>({kind:"idle",message:""});
 const [checking,setChecking]=useState(false);
 const validAmount=Number.isSafeInteger(Number(amount))&&Number(amount)>=1&&Number(amount)<=150000;
 const cleanPhone=phone.replace(/\s/g,"").replace(/^0/,"254");
 const validPhone=/^254(?:7|1)\d{8}$/.test(cleanPhone);
 const reset=(next:Method)=>{setMethod(next);setReview(false);setState({kind:"idle",message:""});};

 async function sendMpesaPrompt(){
  if(!validAmount||!validPhone)return;
  setState({kind:"sending",message:"Connecting securely to M-Pesa…"});
  try{
   const response=await fetch("/api/deposits/stk-push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phoneNumber:cleanPhone,amountKes:Number(amount),idempotencyKey:crypto.randomUUID()})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error??"M-Pesa could not start this request.");
   setState({kind:"pending",intentId:data.depositIntentId,message:"The M-Pesa request was accepted. Check your phone and approve the payment there. Your BinX wallet is not credited until the provider confirms payment."});
  }catch(error){
   setState({kind:"failed",message:error instanceof Error?error.message:"Payment service is temporarily unavailable."});
  }
 }

 async function checkStatus(){
  if(!state.intentId)return;
  setChecking(true);
  try{
   const response=await fetch("/api/deposits/"+state.intentId,{cache:"no-store"});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error??"Could not retrieve payment status.");
   if(data.status==="posted"||data.status==="succeeded"||data.status==="completed"){
    setState({kind:"success",intentId:state.intentId,message:"Payment verified and posted to your BinX wallet."});
   }else if(data.status==="failed"||data.status==="cancelled"||data.status==="expired"){
    setState({kind:"failed",intentId:state.intentId,message:data.failureReason??"The payment was not completed. Your wallet was not credited."});
   }else{
    setState({kind:"pending",intentId:state.intentId,message:"Still waiting for provider confirmation. Do not submit the same payment again."});
   }
  }catch(error){setState(s=>({...s,message:error instanceof Error?error.message:"Status check unavailable."}));}
  finally{setChecking(false);}
 }

 return <section className="market-card asset-form-card asset-deposit-form">
  <div className="market-head"><div><strong>Add funds</strong><br/><small>Choose a payment method to fund your BinX wallet</small></div><span className="pill">DEPOSIT</span></div>
  <div className="binx-deposit-methods" role="group" aria-label="Deposit method">
   <button type="button" className={method==="mpesa"?"binx-pay-method active":"binx-pay-method"} onClick={()=>reset("mpesa")}><Smartphone size={18}/><strong>M-Pesa</strong><small>STK Push</small></button>
   <button type="button" className={method==="airtel"?"binx-pay-method active":"binx-pay-method"} onClick={()=>reset("airtel")}><Radio size={18}/><strong>Airtel Money</strong><small>Mobile money</small></button>
   <button type="button" className={method==="card"?"binx-pay-method active":"binx-pay-method"} onClick={()=>reset("card")}><CreditCard size={18}/><strong>Card</strong><small>Tap / checkout</small></button>
  </div>

  {method==="mpesa"&&<div className="binx-pay-content">
   <div className="binx-provider-banner mpesa"><span className="binx-provider-mark">M</span><div><strong>M-Pesa secure payment</strong><small>We will send a payment approval request to your phone.</small></div><span className="binx-provider-light">●</span></div>
   <label className="binx-pay-label">Amount to deposit <span>KES</span><input value={amount} onChange={e=>{setAmount(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setReview(false);setState({kind:"idle",message:""});}} inputMode="numeric" placeholder="e.g. 1,000"/></label>
   <label className="binx-pay-label">M-Pesa phone number<input value={phone} onChange={e=>{setPhone(e.target.value.replace(/[^0-9+\s]/g,"").slice(0,16));setReview(false);}} inputMode="tel" placeholder="07XX XXX XXX or 2547XX XXX XXX"/><small>Use the number registered with M-Pesa.</small></label>
   {!review&&<button type="button" className="asset-submit-action" disabled={!validAmount||!validPhone||state.kind==="sending"} onClick={()=>setReview(true)}>Review deposit <ArrowRight size={16}/></button>}
   {review&&<div className="binx-approve-card">
    <div className="binx-approve-icon"><Wallet size={20}/></div><div className="binx-approve-heading"><strong>Approve your BinX deposit</strong><small>Review the details before requesting the phone prompt.</small></div>
    <div className="binx-approve-row"><span>Deposit amount</span><strong>KES {Number(amount||0).toLocaleString("en-KE")}</strong></div>
    <div className="binx-approve-row"><span>Payment method</span><strong>M-Pesa · {cleanPhone}</strong></div>
    <div className="binx-approve-row"><span>Pay to</span><strong>BinX deposit account</strong></div>
    <p className="binx-approve-note">A prompt will appear on your phone. Confirm the merchant name and amount shown by M-Pesa, then enter your M-Pesa PIN only on your phone. Never share your PIN with BinX or anyone else.</p>
    <button type="button" className="asset-submit-action" disabled={state.kind==="sending"} onClick={sendMpesaPrompt}>{state.kind==="sending"?<><Loader2 className="binx-spin" size={16}/> Sending request…</>:<>Send M-Pesa approval prompt <ArrowRight size={16}/></>}</button>
    <button type="button" className="binx-text-button" onClick={()=>setReview(false)}>Edit details</button>
   </div>}
   {state.kind!=="idle"&&<div className={"binx-payment-state "+state.kind} role="status">{state.kind==="success"?<CheckCircle2 size={18}/>:state.kind==="sending"?<Loader2 className="binx-spin" size={18}/>:<ShieldCheck size={18}/>}<div><strong>{state.kind==="pending"?"Awaiting your approval":state.kind==="success"?"Deposit confirmed":state.kind==="failed"?"Payment not completed": "Payment request"}</strong><p>{state.message}</p>{state.kind==="pending"&&state.intentId&&<button type="button" className="binx-status-button" disabled={checking} onClick={checkStatus}>{checking?<Loader2 className="binx-spin" size={14}/>:<RefreshCw size={14}/>} Check payment status</button>}</div></div>}
  </div>}

  {method==="airtel"&&<div className="binx-pay-content">
   <div className="binx-provider-banner airtel"><span className="binx-provider-mark">A</span><div><strong>Airtel Money</strong><small>Mobile money deposit option</small></div><span className="binx-provider-tag">SETUP REQUIRED</span></div>
   <div className="binx-provider-unavailable"><Smartphone size={25}/><strong>Airtel Money connection is not active yet</strong><p>BinX needs an approved Airtel Money merchant/collection account and API credentials before it can send a real payment prompt or credit a wallet. We will enable the request form once the provider connection is verified.</p></div>
  </div>}

  {method==="card"&&<div className="binx-pay-content">
   <div className="binx-provider-banner card"><span className="binx-provider-mark"><CreditCard size={21}/></span><div><strong>Card payment</strong><small>Visa · Mastercard · contactless-ready flow</small></div><span className="binx-provider-tag">SETUP REQUIRED</span></div>
   <div className="binx-tap-terminal">
    <div className="binx-terminal-top"><span>BinX PAY</span><span><ShieldCheck size={14}/> SECURE TERMINAL</span></div>
    <div className="binx-contactless"><CreditCard size={43}/><span className="binx-nfc-symbol">)))</span></div>
    <strong>Tap, insert or use your card</strong>
    <p>Designed for a secure card checkout experience. Card details will be collected by the payment provider, not stored by BinX.</p>
    <div className="binx-terminal-amount">KES <span>{Number(amount||0).toLocaleString("en-KE")}</span></div>
   </div>
   <label className="binx-pay-label">Amount to deposit <span>KES</span><input value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9]/g,"").slice(0,6))} inputMode="numeric" placeholder="e.g. 1,000"/></label>
   <div className="binx-provider-unavailable compact"><ShieldCheck size={21}/><strong>Card acquiring is not connected</strong><p>To accept real Visa/Mastercard payments, BinX needs an approved acquiring provider and a provider-hosted checkout integration. The physical tap-to-pay terminal experience at a mall also requires a certified POS terminal and merchant acquiring setup. No card is charged from this preview.</p></div>
  </div>}
  <div className="binx-deposit-security"><ShieldCheck size={15}/><span>Payments are only reflected in your wallet after provider verification. Never share your mobile money PIN or card security code.</span></div>
 </section>;
}
