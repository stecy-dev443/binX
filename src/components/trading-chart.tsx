"use client";

import { useEffect, useMemo, useState } from "react";
import type { PointerEvent } from "react";
import { Activity, AlertCircle, RefreshCw, Minus, TrendingUp, Trash2, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
type ChartPayload = { symbol: string; interval: string; fetchedAt: string; candles: Candle[] };
const intervals = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
type Interval = typeof intervals[number];
const EMPTY_CANDLES: Candle[] = [];

function price(value: number) {
  return value >= 1000 ? value.toLocaleString("en-US", { maximumFractionDigits: 2 }) : value >= 1 ? value.toFixed(4) : value.toPrecision(5);
}

export function TradingChart({ symbol }: { symbol: string }) {
  const [interval, setInterval] = useState<Interval>("1h");
  const [kind, setKind] = useState<"Candles" | "Line">("Candles");
  const [showEma, setShowEma] = useState(false);
  const [payload, setPayload] = useState<ChartPayload | null>(null);
  const [requestState, setRequestState] = useState<{ key: string; status: "idle" | "success" | "error"; error: string }>({ key: "", status: "idle", error: "" });
  const [streamError, setStreamError] = useState("");
  const [pointerX, setPointerX] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState(0);
  const [panStart, setPanStart] = useState<{x:number;offset:number}|null>(null);
  const [selectedDrawing, setSelectedDrawing] = useState<number | null>(null);
  const [editing, setEditing] = useState<{index:number;point:"start"|"end"}|null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const requestKey = `${symbol}:${interval}:${refreshNonce}`;
  const [drawingTool, setDrawingTool] = useState<"none" | "horizontal" | "trend">("none");
  const [pendingPoint, setPendingPoint] = useState<{x:number;y:number}|null>(null);
  const [drawings, setDrawings] = useState<Array<{x1:number;y1:number;x2:number;y2:number}>>([]);
  const hasMatchingPayload = Boolean(payload && payload.symbol === symbol && payload.interval === interval);

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    async function loadHistory() {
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
        if (mounted) { setPayload(result); setRequestState({ key: requestKey, status: "success", error: "" }); setStreamError(""); }
      } catch (cause) {
        if (mounted && !(cause instanceof DOMException && cause.name === "AbortError")) {
          setRequestState({ key: requestKey, status: "error", error: cause instanceof Error ? cause.message : "Chart data is temporarily unavailable." });
        }
      }
    }

    void loadHistory();
    return () => { mounted = false; controller.abort(); };
  }, [symbol, interval, refreshNonce, requestKey]);

  useEffect(() => {
    if (!hasMatchingPayload) return;
    let mounted = true;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let fallbackTimer: number | undefined;
    let reconnectDelay = 2000;

    const applyLiveCandle = (message: { k?: { t: number; o: string; h: string; l: string; c: string; v: string } }) => {
      const k = message.k;
      if (!k || !mounted) return;
      const candle: Candle = {
        time: k.t,
        open: Number(k.o),
        high: Number(k.h),
        low: Number(k.l),
        close: Number(k.c),
        volume: Number(k.v)
      };
      if (![candle.time,candle.open,candle.high,candle.low,candle.close,candle.volume].every(Number.isFinite) ||
          candle.open <= 0 || candle.low > Math.min(candle.open,candle.close) ||
          candle.high < Math.max(candle.open,candle.close) || candle.volume < 0) return;

      setPayload(previous => {
        if (!previous || previous.symbol !== symbol || previous.interval !== interval) return previous;
        const next = [...previous.candles];
        const last = next[next.length - 1];
        if (last && last.time === candle.time) next[next.length - 1] = candle;
        else if (!last || candle.time > last.time) next.push(candle);
        else return previous;
        return { ...previous, candles: next.slice(-200), fetchedAt: new Date().toISOString() };
      });
      setStreamError("");
    };

    const connect = () => {
      if (!mounted) return;
      try {
        socket = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${interval}`);
        socket.onopen = () => {
          reconnectDelay = 2000;
          if (fallbackTimer !== undefined) { window.clearInterval(fallbackTimer); fallbackTimer = undefined; }
          setStreamError("");
        };
        socket.onmessage = event => {
          try { applyLiveCandle(JSON.parse(String(event.data))); } catch { /* ignore malformed stream frames */ }
        };
        socket.onerror = () => socket?.close();
        socket.onclose = () => {
          if (!mounted) return;
          setStreamError("Live feed reconnecting — retaining the last verified price.");
          if (fallbackTimer === undefined) {
            fallbackTimer = window.setInterval(async () => {
              try {
                const response = await fetch(`/api/markets/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=100`, { cache: "no-store" });
                if (!response.ok) return;
                const result = await response.json() as ChartPayload;
                if (mounted && Array.isArray(result.candles)) {
                  setPayload(previous => previous ? { ...result, candles: result.candles } : result);
                }
              } catch { /* keep last verified candles visible */ }
            }, 10000);
          }
          reconnectTimer = window.setTimeout(() => {
            reconnectDelay = Math.min(reconnectDelay * 1.7, 15000);
            connect();
          }, reconnectDelay);
        };
      } catch {
        reconnectTimer = window.setTimeout(connect, reconnectDelay);
      }
    };

    connect();
    return () => {
      mounted = false;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      if (fallbackTimer !== undefined) window.clearInterval(fallbackTimer);
      socket?.close();
    };
  }, [symbol, interval, hasMatchingPayload]);

  const visiblePayload = payload?.symbol === symbol && payload.interval === interval ? payload : null;
  const requestMatches = requestState.key === requestKey;
  const loading = !visiblePayload && !(requestMatches && requestState.status === "error");
  const refreshing = Boolean(visiblePayload) && !(requestMatches && requestState.status === "success");
  const error = requestMatches && requestState.status === "error" ? requestState.error : streamError;
  const candles = visiblePayload?.candles ?? EMPTY_CANDLES;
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
  const addDrawingPoint = (event: PointerEvent<SVGSVGElement>) => {
    if (drawingTool === "none") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const rawX=(event.clientX-rect.left)/rect.width*1000; const rawY=(event.clientY-rect.top)/rect.height*370; const point={x:Math.max(12,Math.min(930,(rawX-500+500*zoom-panOffset)/zoom)),y:Math.max(16,Math.min(316,(rawY-185+185*zoom)/zoom))};
    if (drawingTool === "horizontal") { setDrawings(current => [...current, { x1: 12, y1: point.y, x2: 930, y2: point.y }]); setDrawingTool("none"); return; }
    if (!pendingPoint) setPendingPoint(point);
    else { setDrawings(current => [...current, { x1: pendingPoint.x, y1: pendingPoint.y, x2: point.x, y2: point.y }]); setPendingPoint(null); setDrawingTool("none"); }
  };

  return <section className="bx-chart-shell" aria-label="Interactive market chart">
    <div className="bx-chart-toolbar">
      <div className="bx-chart-intervals" aria-label="Chart timeframe">{intervals.map(value => <button type="button" key={value} className={interval === value ? "active" : ""} aria-pressed={interval === value} onClick={() => setInterval(value)}>{value}</button>)}</div>
      <div className="bx-chart-modes"><button type="button" className={kind === "Candles" ? "active" : ""} aria-pressed={kind === "Candles"} onClick={() => setKind("Candles")}>Candles</button><button type="button" className={kind === "Line" ? "active" : ""} aria-pressed={kind === "Line"} onClick={() => setKind("Line")}>Line</button><button type="button" className={showEma ? "active" : ""} aria-pressed={showEma} onClick={() => setShowEma(v => !v)}>EMA 20</button><button type="button" onClick={() => setZoom(v => Math.min(2.8,Number((v+0.2).toFixed(2))))} title="Zoom in"><ZoomIn size={14}/></button><button type="button" onClick={() => setZoom(v => Math.max(1,Number((v-0.2).toFixed(2))))} title="Zoom out"><ZoomOut size={14}/></button><button type="button" onClick={() => {setZoom(1);setPanOffset(0);setPanStart(null);setSelectedDrawing(null);}} title="Reset chart view"><Maximize2 size={14}/></button><button type="button" className={drawingTool === "horizontal" ? "active" : ""} aria-pressed={drawingTool === "horizontal"} onClick={() => {setDrawingTool(v => v === "horizontal" ? "none" : "horizontal");setPendingPoint(null);}} title="Click chart to place a horizontal price level"><Minus size={13}/> Level</button><button type="button" className={drawingTool === "trend" ? "active" : ""} aria-pressed={drawingTool === "trend"} onClick={() => {setDrawingTool(v => v === "trend" ? "none" : "trend");setPendingPoint(null);}} title="Click twice to draw a trend line"><TrendingUp size={13}/> Trend</button><button type="button" onClick={() => {setDrawings([]);setPendingPoint(null);setDrawingTool("none");setSelectedDrawing(null);setEditing(null);}} title="Clear chart drawings"><Trash2 size={13}/></button><button type="button" className="chart-refresh-button" onClick={() => setRefreshNonce(v => v + 1)} disabled={refreshing}><RefreshCw size={13} className={refreshing ? "chart-spin" : ""}/> Refresh</button></div>
    </div>
    <div className="bx-chart-legend">
      <span>{symbol.replace("USDT", "")}/USDT</span>
      {active && <><strong className={active.close >= active.open ? "chart-positive" : "chart-negative"}>{price(active.close)}</strong><small>O {price(active.open)} · H {price(active.high)} · L {price(active.low)} · C {price(active.close)}</small></>}
      <span className="bx-chart-source"><i/> {visiblePayload ? "Live market" : "Connecting"}</span>
    </div>
    <div className="bx-chart-stage">
      {geometry && !loading ? <svg className="bx-market-svg" viewBox="0 0 1000 370" role="img" aria-label={`${symbol} ${interval} market chart`} onPointerDown={event=>{if(drawingTool==="none"){setPanStart({x:event.clientX,offset:panOffset});event.currentTarget.setPointerCapture(event.pointerId);}else addDrawingPoint(event);}} onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); const rawX=(event.clientX-rect.left)/rect.width*1000; const rawY=(event.clientY-rect.top)/rect.height*370; const px=Math.max(12,Math.min(930,(rawX-500+500*zoom-panOffset)/zoom)); const py=Math.max(16,Math.min(316,(rawY-185+185*zoom)/zoom)); if(editing){setDrawings(current=>current.map((line,i)=>i!==editing.index?line:editing.point==="start"?{...line,x1:px,y1:py}:{...line,x2:px,y2:py}));} else if(panStart){setPanOffset(panStart.offset+event.clientX-panStart.x);} else setPointerX(Math.max(0,Math.min(900,px-12))); }} onPointerUp={()=>{setEditing(null);setPanStart(null);}} onPointerLeave={() => {setPointerX(null);setEditing(null);setPanStart(null);}}><g transform={`translate(${500-(500*zoom)+panOffset},${185-(185*zoom)}) scale(${zoom})`}>
        {[0,1,2,3,4].map(i => { const yy = 16 + i * 75; const val = geometry.high - i * (geometry.high - geometry.low) / 4; return <g key={i}><line x1="12" x2="930" y1={yy} y2={yy} className="chart-grid"/><text x="940" y={yy + 4} className="chart-axis">{price(val)}</text></g>; })}
        {kind === "Candles" ? candles.map((c, i) => { const x = geometry.x(i); const up = c.close >= c.open; const top = geometry.y(Math.max(c.open, c.close)); const bottom = geometry.y(Math.min(c.open, c.close)); const candleWidth = Math.max(2, Math.min(7, 820 / candles.length * .62)); return <g key={c.time}><line x1={x} x2={x} y1={geometry.y(c.high)} y2={geometry.y(c.low)} className={up ? "chart-wick-up" : "chart-wick-down"}/><rect x={x-candleWidth/2} y={top} width={candleWidth} height={Math.max(1.5,bottom-top)} rx=".7" className={up ? "chart-candle-up" : "chart-candle-down"}/></g>; }) : <path d={linePath} className="chart-line-path"/>}
        {showEma && <path d={emaPath} className="chart-ema-path"/>}
        {candles.length > 0 && <g className="chart-current-price"><line x1="12" x2="930" y1={geometry.y(candles[candles.length-1].close)} y2={geometry.y(candles[candles.length-1].close)}/><rect x="934" y={geometry.y(candles[candles.length-1].close)-10} width="62" height="20" rx="3"/><text x="965" y={geometry.y(candles[candles.length-1].close)+4} textAnchor="middle">{price(candles[candles.length-1].close)}</text></g>}
        {drawings.map((line,i)=><g key={i}><line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className={selectedDrawing===i?"chart-user-drawing chart-user-drawing-selected":"chart-user-drawing"} onPointerDown={event=>{event.stopPropagation();setSelectedDrawing(i);}}/><circle cx={line.x1} cy={line.y1} r={selectedDrawing===i?6:0} className="chart-user-drawing-point" onPointerDown={event=>{event.stopPropagation();setSelectedDrawing(i);setEditing({index:i,point:"start"});event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);}}/><circle cx={line.x2} cy={line.y2} r={selectedDrawing===i?6:0} className="chart-user-drawing-point" onPointerDown={event=>{event.stopPropagation();setSelectedDrawing(i);setEditing({index:i,point:"end"});event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);}}/></g>)}
        {pendingPoint && <circle cx={pendingPoint.x} cy={pendingPoint.y} r="4" className="chart-user-drawing-point"/>}
        {pointerX !== null && hovered >= 0 && <g><line x1={geometry.x(hovered)} x2={geometry.x(hovered)} y1="16" y2="316" className="chart-crosshair"/><line x1="12" x2="930" y1={geometry.y(candles[hovered].close)} y2={geometry.y(candles[hovered].close)} className="chart-crosshair"/></g>}
        <text x="12" y="350" className="chart-axis">{new Date(candles[0].time).toLocaleString()}</text><text x="930" y="350" textAnchor="end" className="chart-axis">{new Date(candles[candles.length-1].time).toLocaleString()}</text></g>
      </svg> : <div className="bx-chart-state">{loading ? <><RefreshCw size={18} className="chart-spin"/><strong>Loading verified market candles…</strong></> : <><AlertCircle size={20}/><strong>{error || "Chart data unavailable"}</strong><span>No sample or fabricated candles are displayed.</span><button type="button" className="outline-action" onClick={() => setRefreshNonce(v => v + 1)}>Try again</button></>}</div>}
    </div>
    <div className="bx-chart-footer"><span><Activity size={13}/> {loading ? "Connecting" : error ? "Last verified data" : "Auto-refresh active"}</span><span>{visiblePayload ? "Updated " + new Date(visiblePayload.fetchedAt).toLocaleTimeString() : "Waiting for provider"}</span><span>{drawingTool === "horizontal" ? "Tap chart to place a price level" : drawingTool === "trend" ? "Tap two points to draw a trend line" : "Drag to pan · select a drawing to edit · drawings are temporary"}</span></div>
  </section>;
}
