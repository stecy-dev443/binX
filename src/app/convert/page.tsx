"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownUp, ArrowLeft, Info, ShieldCheck, Clock3 } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import "./convert.css";

const assets = ["BTC", "ETH", "BNB", "SOL", "USDT"];

export default function ConvertPage() {
  const [mode, setMode] = useState<"Instant" | "Limit" | "Recurring">("Instant");
  const [from, setFrom] = useState("BTC");
  const [to, setTo] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("Weekly");

  const swap = () => { setFrom(to); setTo(from); };

  return <main className="exchange-page bx-convert-page">
    <ExchangeNav />
    <div className="exchange-container">
      <div className="page-breadcrumb"><Link href="/">BinX</Link><span>/</span>Trade<span>/</span>Convert</div>
      <section className="bx-convert-heading">
        <div><div className="ex-eyebrow">CONVERT ASSETS</div><h1>Convert</h1><p>Preview the simple way to exchange one digital asset for another.</p></div>
        <Link href="/trade" className="outline-action"><ArrowLeft size={15}/> Spot trading</Link>
      </section>
      <div className="bx-convert-layout">
        <section className="bx-convert-card">
          <div className="bx-convert-tabs" role="tablist" aria-label="Conversion mode">
            {(["Instant", "Limit", "Recurring"] as const).map(item => <button key={item} role="tab" aria-selected={mode === item} className={mode === item ? "active" : ""} onClick={() => setMode(item)}>{item}</button>)}
          </div>
          <div className="bx-convert-fields">
            <label className="bx-convert-field"><span>{mode === "Recurring" ? "Amount per purchase" : "You pay"}</span><div><input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" aria-label="Amount to convert"/><select value={from} onChange={e => setFrom(e.target.value)} aria-label="Asset to convert from">{assets.filter(a => a !== to).map(a => <option key={a}>{a}</option>)}</select></div></label>
            <button className="bx-convert-swap" onClick={swap} aria-label="Swap assets"><ArrowDownUp size={17}/></button>
            <label className="bx-convert-field"><span>You receive</span><div><input value="—" readOnly aria-label="Estimated amount received"/><select value={to} onChange={e => setTo(e.target.value)} aria-label="Asset to convert to">{assets.filter(a => a !== from).map(a => <option key={a}>{a}</option>)}</select></div></label>
          </div>
          {mode === "Limit" && <label className="bx-convert-extra"><span>Target price</span><input inputMode="decimal" placeholder="Enter target price"/></label>}
          {mode === "Recurring" && <label className="bx-convert-extra"><span>Purchase frequency</span><select value={frequency} onChange={e => setFrequency(e.target.value)}><option>Daily</option><option>Weekly</option><option>Biweekly</option><option>Monthly</option></select></label>}
          <div className="bx-convert-quote"><span>Indicative rate</span><strong>Unavailable</strong><small>A live conversion provider is not connected.</small></div>
          <button className="bx-convert-disabled" disabled>Preview conversion</button>
          <p className="bx-convert-footnote"><ShieldCheck size={14}/> Conversion is preview-only. No quote, order or asset transfer will be created.</p>
        </section>
        <aside className="bx-convert-aside">
          <div className="bx-convert-aside-icon"><ArrowDownUp size={22}/></div>
          <h2>Simple asset conversion</h2>
          <p>Choose the asset you want to pay and the asset you want to receive. When enabled, BinX will show a firm quote before you confirm.</p>
          <div className="bx-convert-info"><Info size={16}/><span>Live quotes, supported assets, limits and execution are not yet available in this preview.</span></div>
          <div className="bx-convert-info"><Clock3 size={16}/><span>Conversion history will appear in your Orders area after the conversion service launches.</span></div>
        </aside>
      </div>
    </div>
    <ExchangeFooter/>
  </main>;
}
