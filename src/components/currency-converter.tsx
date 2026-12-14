"use client";

import { useEffect, useState } from "react";
import { convertMinorUnits, formatMinorUnits, parseMinorUnits } from "@/lib/finance/money";

const currencies = ["KES", "USD", "EUR", "GBP", "CAD", "AUD", "ZAR", "UGX", "TZS", "NGN"];
const precision: Record<string, number> = { UGX: 0, KES: 2, USD: 2, EUR: 2, GBP: 2, CAD: 2, AUD: 2, ZAR: 2, TZS: 2, NGN: 2 };

type RateResponse = {
  base: string;
  quote: string;
  rate: string;
  source: string;
  observedAt: string | null;
  nextUpdateAt: string | null;
  rateType: string;
  attribution?: string;
  attributionUrl?: string;
};

const inputStyle = {background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:"13px 12px",color:"#f4f5f2",outline:"none",width:"100%",fontSize:14};

export function CurrencyConverter() {
  const [amount, setAmount] = useState("1000");
  const [base, setBase] = useState("KES");
  const [quote, setQuote] = useState("USD");
  const [rate, setRate] = useState<RateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/rates?base=" + base + "&quote=" + quote, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Rate unavailable");
        if (active) { setRate(result as RateResponse); setError(""); }
      } catch (err) {
        if (active) { setRate(null); setError(err instanceof Error ? err.message : "Rate unavailable"); }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [base, quote]);

  let converted = "—";
  let amountError = "";
  if (rate) {
    try {
      const minor = parseMinorUnits(amount, precision[base]);
      const result = convertMinorUnits(minor, rate.rate, precision[base], precision[quote]);
      converted = formatMinorUnits(result, precision[quote]);
    } catch (err) {
      amountError = err instanceof Error ? err.message : "Enter a valid amount.";
    }
  }

  return (
    <div className="market-card">
      <div className="market-head"><div><strong>Reference converter</strong><br/><small>Calculate an indicative currency equivalent</small></div><span className="pill">DAILY RATES</span></div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,paddingTop:20}}>
        <label style={{display:"grid",gap:8,fontSize:11,color:"var(--muted)"}}>You send
          <input style={inputStyle} inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} aria-label="Amount to convert"/>
          <select style={inputStyle} value={base} onChange={e=>setBase(e.target.value)} aria-label="Source currency">{currencies.map(code=><option key={code} value={code}>{code}</option>)}</select>
        </label>
        <label style={{display:"grid",gap:8,fontSize:11,color:"var(--muted)"}}>You receive (reference)
          <div style={{...inputStyle,minHeight:47,display:"flex",alignItems:"center",fontSize:18,fontWeight:800,color:"var(--yellow)"}}>{converted}</div>
          <select style={inputStyle} value={quote} onChange={e=>setQuote(e.target.value)} aria-label="Target currency">{currencies.map(code=><option key={code} value={code}>{code}</option>)}</select>
        </label>
      </div>
      {loading && <p style={{fontSize:11,color:"var(--muted)"}}>Loading reference rate…</p>}
      {error && <p role="status" style={{fontSize:11,color:"var(--red)"}}>{error}</p>}
      {amountError && <p role="status" style={{fontSize:11,color:"var(--red)"}}>{amountError}</p>}
      {rate && <div style={{borderTop:"1px solid var(--line)",paddingTop:15,marginTop:15}}>
        <p style={{fontSize:12,margin:"0 0 7px"}}>1 {base} = <strong>{rate.rate} {quote}</strong></p>
        <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6,margin:0}}>Source: {rate.source} · Updated: {rate.observedAt ?? "not supplied"} · Next update: {rate.nextUpdateAt ?? "not supplied"}</p>
        {rate.attributionUrl && <a href={rate.attributionUrl} target="_blank" rel="noreferrer" style={{fontSize:10,color:"var(--yellow)",display:"inline-block",marginTop:7}}>{rate.attribution}</a>}
      </div>}
      <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.6,marginBottom:0}}>Daily reference rates only. Not live interbank rates, a guaranteed quote, a fee-inclusive payout amount or an executable transaction price. BinX will require a contracted quote provider before enabling conversions of customer funds.</p>
    </div>
  );
}