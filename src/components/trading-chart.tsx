"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertCircle, RefreshCw } from "lucide-react";

type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
type ChartPayload = { symbol: string; interval: string; source: string; fetchedAt: string; candles: Candle[] };
const intervals = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
type Interval = typeof intervals[number];

function price(value: number) {
  return value >= 1000 ? value.toLocaleString("en-US", { maximumFractionDigits: 2 }) : value >= 1 ? value.toFixed(4) : value.toPrecision(5);
}

export function TradingChart({ symbol }: { symbol: string }) {
  const [interval, setInterval] = useState<Interval>("1h");
  const [kind, setKind] = useState<"Candles" | "Line">("Candles");
  const [showEma, setShowEma] = useState(false);
  const [payload, setPayload] = useState<ChartPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [pointerX, setPointerX] = useState<number | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const hasPayload = useRef(false);
  hasPayload.current = Boolean(payload && payload.symbol === symbol && payload.interval === interval);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let currentController: AbortController | null = null;
    if (!hasPayload.current) setLoading(true);
    else setRefreshing(true);
    setError("");

    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      const controller = new AbortController();
      currentController = controller;
      try {
        const response = await fetch(`/api/markets/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=100`, {
          cache: "no-store",
          signal: controller.signal
        });
        const result = await response.json() as ChartPayload & { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Chart data is temporarily unavailable.");
        if (!Array.isArray(result.candles) || result.candles.length < 2) throw new Error("Not enough verified candle data is available yet.");
        const valid = result.candles.every((c, i, all) =>
          Number.isFinite(c.time) && [c.open,c.high,c.low,c.close,c.volume].every(Number.isFinite) &&
          c.low <= Math.min(c.open,c.close) && c.high >= Math.max(c.open,c.close) &&
          (i === 0 || c.time > all[i - 1].time)
        );
        if (!valid) throw new Error("The chart provider returned incomplete or out-of-order candles.");
        if (active) { setPayload(result); hasPayload.current = true; setError(""); }
      } catch (cause) {
        if (active && !(cause instanceof DOMException && cause.name === "AbortError")) {
          if (!hasPayload.current) setError(cause instanceof Error ? cause.message : "Chart data is temporarily unavailable.");
          else setError("Refresh delayed — showing the last verified candles.");
        }
      } finally {
        inFlight = false;
        if (active) { setLoading(false); setRefreshing(false); }
      }
    };

    void load();
    const timer = window.setInterval(() => void load(), 10_000);
    return () => {
      active = false;
      currentController?.abort();
      window.clearInterval(timer);
    };
  }, [symbol, interval, refreshNonce]);

  const visiblePayload = payload?.symbol === symbol && payload.interval === interval ? payload : null;
  const candles = visiblePayload?.candles ?? [];
  const geometry = useMemo(() => {
    if (candles.length < 2) return null;
    const left = 12, top = 16, width = 900, height = 300;
    const min = Math.min(...candles.map(c => c.low));
    const max = Math.max(...candles.map(c => c.high));
    const pad = (max - min) * 0.08 || max * 0.001;
    const low = min - pad, high = max + pad;
    const y = (v: number) => top + (high - v) / (high - low) * height;
    const x = (i: number) => left + i * width / (candles.length - 1);
    const ema: number[] = [];
    const alpha = 2 / 21;
    candles.forEach((c, i) => ema.push(i === 0 ? c.close : c.close * alpha + ema[i - 1] * (1 - alpha)));
    return { left, top, width, height, low, high, y, x, ema };
  }, [candles]);

  const hovered = pointerX !== null && geometry ? Math.max(0, Math.min(candles.length - 1, Math.round(pointerX / 900 * (candles.length - 1)))) : -1;
  const active = hovered >= 0 ? candles[hovered] : candles[candles.length - 1];
  const linePath = geometry ? candles.map((c, i) => `${i ? "L" : "M"} ${geometry.x(i)} ${geometry.y(c.close)}`).join(" ") : "";
  const emaPath = geometry ? geometry.ema.map((v, i) => `${i ? "L" : "M"} ${geometry.x(i)} ${geometry.y(v)}`).join(" ") : "";

  return <section className="bx-chart-shell" aria-label="Interactive market chart">
    <div className="bx-chart-toolbar">
      <div className="bx-chart-intervals" aria-label="Chart timeframe">{intervals.map(value => <button type="button" key={value} className={interval === value ? "active" : ""} aria-pressed={interval === value} onClick={() => setInterval(value)}>{value}</button>)}</div>
      <div className="bx-chart-modes"><button type="button" className={kind === "Candles" ? "active" : ""} aria-pressed={kind === "Candles"} onClick={() => setKind("Candles")}>Candles</button><button type="button" className={kind === "Line" ? "active" : ""} aria-pressed={kind === "Line"} onClick={() => setKind("Line")}>Line</button><button type="button" className={showEma ? "active" : ""} aria-pressed={showEma} onClick={() => setShowEma(v => !v)}>EMA 20</button><button type="button" className="chart-refresh-button" onClick={() => setRefreshNonce(v => v + 1)} disabled={refreshing}><RefreshCw size={13} className={refreshing ? "chart-spin" : ""}/> Refresh</button></div>
    </div>
    <div className="bx-chart-legend">
      <span>{symbol.replace("USDT", "")}/USDT</span>
      {active && <><strong className={active.close >= active.open ? "chart-positive" : "chart-negative"}>{price(active.close)}</strong><small>O {price(active.open)} · H {price(active.high)} · L {price(active.low)} · C {price(active.close)}</small></>}
      <span className="bx-chart-source"><i/> {visiblePayload?.source ?? "Binance public candles"}</span>
    </div>
    <div className="bx-chart-stage">
      {geometry && !loading ? <svg className="bx-market-svg" viewBox="0 0 1000 370" role="img" aria-label={`${symbol} ${interval} market chart`} onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); setPointerX(Math.max(0, Math.min(900, (event.clientX - rect.left) / rect.width * 1000 - 12))); }} onPointerLeave={() => setPointerX(null)}>
        {[0,1,2,3,4].map(i => { const yy = 16 + i * 75; const val = geometry.high - i * (geometry.high - geometry.low) / 4; return <g key={i}><line x1="12" x2="930" y1={yy} y2={yy} className="chart-grid"/><text x="940" y={yy + 4} className="chart-axis">{price(val)}</text></g>; })}
        {kind === "Candles" ? candles.map((c, i) => { const x = geometry.x(i); const up = c.close >= c.open; const top = geometry.y(Math.max(c.open, c.close)); const bottom = geometry.y(Math.min(c.open, c.close)); const candleWidth = Math.max(2, Math.min(7, 820 / candles.length * .62)); return <g key={c.time}><line x1={x} x2={x} y1={geometry.y(c.high)} y2={geometry.y(c.low)} className={up ? "chart-wick-up" : "chart-wick-down"}/><rect x={x-candleWidth/2} y={top} width={candleWidth} height={Math.max(1.5,bottom-top)} rx=".7" className={up ? "chart-candle-up" : "chart-candle-down"}/></g>; }) : <path d={linePath} className="chart-line-path"/>}
        {showEma && <path d={emaPath} className="chart-ema-path"/>}
        {pointerX !== null && hovered >= 0 && <g><line x1={geometry.x(hovered)} x2={geometry.x(hovered)} y1="16" y2="316" className="chart-crosshair"/><line x1="12" x2="930" y1={geometry.y(candles[hovered].close)} y2={geometry.y(candles[hovered].close)} className="chart-crosshair"/></g>}
        <text x="12" y="350" className="chart-axis">{new Date(candles[0].time).toLocaleString()}</text><text x="930" y="350" textAnchor="end" className="chart-axis">{new Date(candles[candles.length-1].time).toLocaleString()}</text>
      </svg> : <div className="bx-chart-state">{loading ? <><RefreshCw size={18} className="chart-spin"/><strong>Loading verified market candles…</strong></> : <><AlertCircle size={20}/><strong>{error || "Chart data unavailable"}</strong><span>No sample or fabricated candles are displayed.</span><button type="button" className="outline-action" onClick={() => setRefreshNonce(v => v + 1)}>Try again</button></>}</div>}
    </div>
    <div className="bx-chart-footer"><span><Activity size={13}/> {loading ? "Connecting" : error ? "Last verified data" : "Auto-refresh active"}</span><span>{visiblePayload ? "Updated " + new Date(visiblePayload.fetchedAt).toLocaleTimeString() : "Waiting for provider"}</span><span>Refreshes every 10 seconds · Public market data</span></div>
  </section>;
}
