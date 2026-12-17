"use client";

import { useState } from "react";
import { DataCell, PriceText, TypeLabel } from "@/components/ui/typography";

const marketRows = [
  { asset: "BTC / USDT", last: 67432.18, change: 2.41, volume: "1.28B" },
  { asset: "ETH / USDT", last: 3521.64, change: -0.83, volume: "642.5M" },
  { asset: "SOL / USDT", last: 148.27, change: 4.16, volume: "318.2M" }
];

const orderRows = [
  { price: 67432.18, amount: 0.8421, total: 56764.22, side: "ask" },
  { price: 67431.92, amount: 1.2054, total: 81245.09, side: "ask" },
  { price: 67431.55, amount: 0.5628, total: 37941.16, side: "bid" },
  { price: 67431.20, amount: 2.0142, total: 135840.54, side: "bid" }
] as const;

export function TypographyPreview() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  return (
    <main className="type-preview" data-theme={theme}>
      <div className="type-preview-inner">
        <header className="type-preview-header">
          <div>
            <TypeLabel>BINX DESIGN SYSTEM / 01</TypeLabel>
            <h1 className="type-display">Typography, tuned for markets.</h1>
            <p className="type-body type-intro">
              A practical type system for fast scanning, precise prices and calm decision-making.
            </p>
          </div>
          <div className="type-theme-switch" role="group" aria-label="Preview theme">
            <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>Dark</button>
            <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>Light</button>
          </div>
        </header>

        <section className="type-section" aria-labelledby="type-scale-title">
          <div className="type-section-heading">
            <div><TypeLabel>01 / TYPE SCALE</TypeLabel><h2 id="type-scale-title" className="type-h2">A clear hierarchy</h2></div>
            <span className="type-muted">IBM Plex Sans · 400–700</span>
          </div>
          <div className="type-scale-grid">
            <div><span className="type-spec">DISPLAY / 40 · 600</span><p className="type-display">Market overview</p></div>
            <div><span className="type-spec">H1 / 32 · 600</span><p className="type-h1">Your assets</p></div>
            <div><span className="type-spec">H2 / 24 · 600</span><p className="type-h2">Spot markets</p></div>
            <div><span className="type-spec">H3 / 20 · 600</span><p className="type-h3">Open orders</p></div>
            <div><span className="type-spec">BODY / 14 · 400</span><p className="type-body">Manage your portfolio and review market activity in one place.</p></div>
            <div><span className="type-spec">LABEL / 12 · 500</span><p className="type-label">24H TRADING VOLUME</p></div>
            <div><span className="type-spec">CAPTION / 11 · 400</span><p className="type-caption">Last updated just now · Public market reference</p></div>
            <div><span className="type-spec">BUTTON / 14 · 600</span><button className="type-primary-button" type="button">View markets</button></div>
          </div>
        </section>

        <section className="type-section" aria-labelledby="type-prices-title">
          <div className="type-section-heading">
            <div><TypeLabel>02 / FINANCIAL DATA</TypeLabel><h2 id="type-prices-title" className="type-h2">Prices that stay aligned</h2></div>
            <span className="type-muted">Tabular numerals · fixed decimals</span>
          </div>
          <div className="type-price-card">
            <div><span className="type-label">BTC / USDT</span><p className="type-price-large"><PriceText value={67432.18} prefix="$" decimals={2}/></p><span className="type-positive">+2.41% <span className="type-muted">past 24h</span></span></div>
            <div className="type-price-side"><span className="type-caption">24H HIGH</span><strong><PriceText value={68110.5} prefix="$" decimals={2}/></strong><span className="type-caption">24H LOW</span><strong><PriceText value={65802.07} prefix="$" decimals={2}/></strong></div>
          </div>
          <div className="type-table-wrap">
            <table className="type-table">
              <caption className="type-sr-only">Example market prices and daily changes</caption>
              <thead><tr><th>Market</th><th>Last price</th><th>24h change</th><th>24h volume</th></tr></thead>
              <tbody>{marketRows.map(row => <tr key={row.asset}><td>{row.asset}</td><td className="type-number"><PriceText value={row.last} decimals={2}/></td><td className={row.change >= 0 ? "type-positive type-number" : "type-negative type-number"}>{row.change > 0 ? "+" : ""}{row.change.toFixed(2)}%</td><td className="type-number">{row.volume}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="type-section" aria-labelledby="type-orderbook-title">
          <div className="type-section-heading">
            <div><TypeLabel>03 / ORDER BOOK</TypeLabel><h2 id="type-orderbook-title" className="type-h2">Compact, never cramped</h2></div>
            <span className="type-muted">Right-aligned numeric columns</span>
          </div>
          <div className="type-orderbook">
            <div className="type-orderbook-head"><span>PRICE (USDT)</span><span>AMOUNT (BTC)</span><span>TOTAL (USDT)</span></div>
            {orderRows.map((row, index) => <div className={`type-orderbook-row ${row.side}`} key={index}><DataCell align="left"><PriceText value={row.price} decimals={2}/></DataCell><DataCell><PriceText value={row.amount} decimals={4}/></DataCell><DataCell><PriceText value={row.total} decimals={2}/></DataCell></div>)}
          </div>
        </section>

        <footer className="type-preview-footer">
          <span>English · Kiswahili · Latin Extended · Unicode fallback</span>
          <span>Text scales with browser settings · Theme preview is local to this page</span>
        </footer>
      </div>
    </main>
  );
}
