"use client";
import {useEffect,useMemo,useState,useSyncExternalStore} from "react";
import Link from "next/link";
import {ArrowDown,ArrowUp,Search,Star,TrendingUp} from "lucide-react";
type Market={symbol:string;name:string;quote:string;price:string;askPrice:string;changePercent:string;observedAt:string};
type ResponseData={fetchedAt:string;markets:Market[]};
const icons:Record<string,string>={BTCUSDT:"₿",ETHUSDT:"◆",BNBUSDT:"B",SOLUSDT:"◎",XRPUSDT:"X",ADAUSDT:"A",DOGEUSDT:"Ð",TRXUSDT:"T",LINKUSDT:"⬡",AVAXUSDT:"▲",DOTUSDT:"●",LTCUSDT:"Ł",BCHUSDT:"₿",GRAMUSDT:"T",SUIUSDT:"S",NEARUSDT:"N"};
const symbols=["btcusdt","ethusdt","bnbusdt","solusdt","xrpusdt","adausdt","dogeusdt","trxusdt","linkusdt","avaxusdt","dotusdt","ltcusdt","bchusdt","gramusdt","suiusdt","nearusdt"];
const FAVORITES_EVENT="binx:favorites-change";
const EMPTY_FAVORITES:string[]=[];
let favoritesCacheRaw:string|null|undefined=undefined;
let favoritesCache: string[]=EMPTY_FAVORITES;
function getFavoritesSnapshot(){
 if(typeof window==="undefined")return EMPTY_FAVORITES;
 let raw:string|null;
 try{raw=window.localStorage.getItem("binx:favorites");}catch{return EMPTY_FAVORITES;}
 if(raw===favoritesCacheRaw)return favoritesCache;
 favoritesCacheRaw=raw;
 try{const parsed=raw?JSON.parse(raw):[];favoritesCache=Array.isArray(parsed)?parsed.filter((x):x is string=>typeof x==="string"):EMPTY_FAVORITES;}
 catch{favoritesCache=EMPTY_FAVORITES;}
 return favoritesCache;
}
function subscribeFavorites(callback:()=>void){
 window.addEventListener("storage",callback);
 window.addEventListener(FAVORITES_EVENT,callback);
 return()=>{window.removeEventListener("storage",callback);window.removeEventListener(FAVORITES_EVENT,callback);};
}
export function MarketBoard(){
 const [data,setData]=useState<ResponseData|null>(null),[error,setError]=useState(""),[query,setQuery]=useState(""),[category,setCategory]=useState("All");
 const favorites=useSyncExternalStore(subscribeFavorites,getFavoritesSnapshot,()=>EMPTY_FAVORITES);
 const toggleFavorite=(symbol:string)=>{const next=favorites.includes(symbol)?favorites.filter(s=>s!==symbol):[...favorites,symbol];try{window.localStorage.setItem("binx:favorites",JSON.stringify(next));window.dispatchEvent(new Event(FAVORITES_EVENT));}catch{}};
 useEffect(()=>{let active=true;const load=async()=>{try{const r=await fetch("/api/markets",{cache:"no-store"});if(!r.ok)throw new Error("Market prices are temporarily unavailable.");const j=await r.json() as ResponseData;if(active){setData(j);setError("");}}catch(e){if(active)setError(e instanceof Error?e.message:"Market data unavailable.");}};void load();
 let socket:WebSocket|null=null,retry:number|undefined,delay=1500;
 const connect=()=>{if(!active)return;try{socket=new WebSocket("wss://stream.binance.com:9443/stream?streams="+symbols.map(s=>s+"@ticker").join("/"));socket.onopen=()=>{delay=1500;};socket.onmessage=e=>{try{const event=JSON.parse(String(e.data)) as {data?:{s:string;c:string;a:string;P:string;E:number}};const t=event.data;if(!t||!active)return;setData(prev=>{const current=prev?.markets??[];const row:Market={symbol:t.s,name:t.s.replace('USDT',''),quote:'USDT',price:t.c,askPrice:t.a,changePercent:t.P,observedAt:new Date(t.E).toISOString()};const next=current.some(m=>m.symbol===t.s)?current.map(m=>m.symbol===t.s?row:m):[...current,row];return {markets:next,fetchedAt:new Date(t.E).toISOString()};});setError("");}catch{}};socket.onclose=()=>{if(active){setError("Reconnecting to live prices…");retry=window.setTimeout(connect,delay);delay=Math.min(delay*1.8,15000);}};socket.onerror=()=>socket?.close();}catch{retry=window.setTimeout(connect,delay);}};
 connect();return()=>{active=false;if(retry)window.clearTimeout(retry);socket?.close();};},[]);
 const rows=useMemo(()=>(data?.markets??[]).filter(m=>(category==="Favorites"?favorites.includes(m.symbol):category==="Gainers"?Number(m.changePercent)>0:category==="Losers"?Number(m.changePercent)<0:true)&&(m.symbol+" "+m.name).toLowerCase().includes(query.toLowerCase())),[data,query,category,favorites]);
 return <section className="market-board"><div className="market-toolbar" id="favorites"><div className="market-categories">{["All","Favorites","Gainers","Losers"].map(x=><button key={x} className={category===x?"selected":""} onClick={()=>setCategory(x)}>{x}</button>)}</div><label className="market-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search coin name or symbol"/></label></div>
 <div className="market-table-wrap"><table className="market-table"><thead><tr><th>Asset</th><th>Last price</th><th>Ask price</th><th>24h change</th><th></th></tr></thead><tbody>{rows.map(m=>{const up=Number(m.changePercent)>=0;return <tr key={m.symbol}><td><div className="market-asset"><button className={favorites.includes(m.symbol)?"fav active":"fav"} aria-label={favorites.includes(m.symbol)?"Remove favorite":"Add favorite"} aria-pressed={favorites.includes(m.symbol)} onClick={()=>toggleFavorite(m.symbol)}><Star size={14} fill={favorites.includes(m.symbol)?"currentColor":"none"}/></button><span className="market-coin">{icons[m.symbol]??"•"}</span><span><strong>{m.name}</strong><small>{m.symbol}</small></span></div></td><td className="market-price">USDT {Number(m.price).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:8})}</td><td className="market-price">USDT {Number(m.askPrice).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:8})}</td><td><span className={up?"market-up":"market-down"}>{up?<ArrowUp size={13}/>:<ArrowDown size={13}/>} {Math.abs(Number(m.changePercent)).toFixed(2)}%</span></td><td><Link className="trade-link" href={"/trade?symbol="+m.symbol}>Trade <TrendingUp size={13}/></Link></td></tr>})}{!rows.length&&<tr><td colSpan={5} className="market-empty">{error||(data?"No markets match your search.":"Connecting to market data…")}</td></tr>}</tbody></table></div>
 <div className="market-board-foot"><span>{data?"Live prices · Updated "+new Date(data.fetchedAt).toLocaleTimeString():"Waiting for market data"}</span><span>{rows.length} markets displayed</span></div><p className="market-disclaimer">Market prices are indicative public-market references. They are not BinX order-book liquidity or guaranteed execution prices.</p></section>;
}