"use client";
import {useEffect,useState} from "react";
type Market={symbol:string;name:string;price:string;changePercent:string;observedAt:string};
type MarketResponse={fetchedAt:string;markets:Market[]};
const names:Record<string,string>={BTCUSDT:"Bitcoin",ETHUSDT:"Ethereum",BNBUSDT:"BNB",SOLUSDT:"Solana",XRPUSDT:"XRP",ADAUSDT:"Cardano",DOGEUSDT:"Dogecoin",TRXUSDT:"TRON",LINKUSDT:"Chainlink",AVAXUSDT:"Avalanche",DOTUSDT:"Polkadot",LTCUSDT:"Litecoin",BCHUSDT:"Bitcoin Cash",TONUSDT:"Toncoin",SUIUSDT:"Sui",NEARUSDT:"NEAR Protocol"};
const icons:Record<string,string>={BTCUSDT:"₿",ETHUSDT:"◆",BNBUSDT:"B",SOLUSDT:"◎",XRPUSDT:"X",ADAUSDT:"A",DOGEUSDT:"Ð",TRXUSDT:"T",LINKUSDT:"⬡",AVAXUSDT:"▲",DOTUSDT:"●",LTCUSDT:"Ł",BCHUSDT:"₿",TONUSDT:"T",SUIUSDT:"S",NEARUSDT:"N"};
const symbols=Object.keys(names).map(s=>s.toLowerCase());
export function MarketWatch(){
 const [data,setData]=useState<MarketResponse|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[connected,setConnected]=useState(false);
 useEffect(()=>{let active=true;const load=async()=>{try{const r=await fetch("/api/markets",{cache:"no-store"});if(!r.ok)throw new Error("Market prices are temporarily unavailable.");const result=await r.json() as MarketResponse;if(active){setData(result);setError("");}}catch{if(active)setError("Market prices are temporarily unavailable.");}finally{if(active)setLoading(false);}};void load();
 let socket:WebSocket|null=null,retry:number|undefined,delay=1500;
 const connect=()=>{if(!active)return;try{socket=new WebSocket("wss://stream.binance.com:9443/stream?streams="+symbols.map(s=>s+"@ticker").join("/"));socket.onopen=()=>{delay=1500;setConnected(true);};socket.onmessage=e=>{try{const t=JSON.parse(String(e.data)).data as {s:string;c:string;P:string;E:number};if(!t||!active||!names[t.s])return;setData(prev=>{const current=prev?.markets??[];const row:Market={symbol:t.s,name:names[t.s],price:t.c,changePercent:t.P,observedAt:new Date(t.E).toISOString()};const next=current.some(m=>m.symbol===t.s)?current.map(m=>m.symbol===t.s?row:m):[...current,row];return {markets:next,fetchedAt:new Date(t.E).toISOString()};});setError("");setLoading(false);}catch{}};socket.onclose=()=>{if(active){setConnected(false);setError("Reconnecting to live prices…");retry=window.setTimeout(connect,delay);delay=Math.min(delay*1.8,15000);}};socket.onerror=()=>socket?.close();}catch{retry=window.setTimeout(connect,delay);}};connect();
 return()=>{active=false;if(retry)window.clearTimeout(retry);socket?.close();};},[]);
 const markets=data?.markets??[];
 return <aside className="market-card" id="markets"><div className="market-head"><div><strong>Crypto market watch</strong><br/><small>Live digital asset prices</small></div><span className="pill">{connected&&markets.length?"LIVE":markets.length?"UPDATING":"CONNECTING"}</span></div>
 {markets.slice(0,8).map(m=>{const change=Number(m.changePercent),positive=change>=0;return <div className="pair" key={m.symbol}><div className="coin"><span className="coin-icon">{icons[m.symbol]??"•"}</span><div><strong>{m.symbol.replace("USDT","")}</strong><small>{m.name}</small></div></div><div className="price">{Number(m.price).toLocaleString("en-US",{maximumFractionDigits:8})} <small style={{color:positive?"var(--green)":"var(--red)"}}>{positive?"+":""}{change.toFixed(2)}%</small></div></div>})}
 {!markets.length&&<div style={{padding:"25px 0",fontSize:12,color:"var(--muted)"}}>{loading?"Connecting to live markets…":error||"Waiting for the first market update…"}</div>}
 <div className="card-foot"><span>{markets.length?"Updated "+new Date(data!.fetchedAt).toLocaleTimeString():"Waiting for prices"}</span><span>{markets.length?markets.length+" markets":"Connecting"}</span></div>
 <p style={{fontSize:10,color:"var(--muted)",lineHeight:1.5,marginBottom:0}}>Market information only. Prices are references, not an order book or guaranteed execution quote.</p></aside>;
}
