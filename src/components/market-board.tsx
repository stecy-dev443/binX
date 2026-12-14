"use client";

import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowDown,ArrowUp,Search,Star,TrendingUp} from "lucide-react";

type Market={symbol:string;name:string;quote:string;price:string;changePercent:string;observedAt:string;quoteVolume?:string};
type ResponseData={source:string;fetchedAt:string;markets:Market[]};

const categories=["All","Favorites","Hot","Gainers","Losers","24h Vol"];

export function MarketBoard(){
  const [data,setData]=useState<ResponseData|null>(null);
  const [error,setError]=useState("");
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("All");
  const [favorites,setFavorites]=useState<string[]>([]);
  const [favoritesLoaded,setFavoritesLoaded]=useState(false);

  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      const params=new URLSearchParams(window.location.search);
      setQuery(params.get("q")??"");
      try{
        const saved=window.localStorage.getItem("binx-market-favorites");
        if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setFavorites(parsed.filter((x):x is string=>typeof x==="string"));}
      }catch{/* Ignore invalid local preference data. */}
      setFavoritesLoaded(true);
    },0);
    return()=>window.clearTimeout(timer);
  },[]);

  useEffect(()=>{
    if(favoritesLoaded){try{window.localStorage.setItem("binx-market-favorites",JSON.stringify(favorites));}catch{/* Preferences remain usable for this session. */}}
  },[favorites,favoritesLoaded]);

  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try{
        const r=await fetch("/api/markets",{cache:"no-store"});
        if(!r.ok)throw new Error("Market data is temporarily unavailable.");
        const j=await r.json() as ResponseData;
        if(active){setData(j);setError("");}
      }catch(e){if(active)setError(e instanceof Error?e.message:"Market data unavailable.");}
    };
    void load();
    const timer=window.setInterval(()=>void load(),30000);
    return()=>{active=false;window.clearInterval(timer);};
  },[]);

  const rows=useMemo(()=>{
    let list=(data?.markets??[]).filter(m=>(m.symbol+" "+m.name).toLowerCase().includes(query.toLowerCase()));
    if(category==="Favorites")list=list.filter(m=>favorites.includes(m.symbol));
    if(category==="Gainers")list=list.filter(m=>Number(m.changePercent)>0).sort((a,b)=>Number(b.changePercent)-Number(a.changePercent));
    else if(category==="Losers")list=list.filter(m=>Number(m.changePercent)<0).sort((a,b)=>Number(a.changePercent)-Number(b.changePercent));
    else if(category==="Hot")list=list.slice().sort((a,b)=>Number(b.quoteVolume??0)-Number(a.quoteVolume??0)).slice(0,5);
    else if(category==="24h Vol")list=list.slice().sort((a,b)=>Number(b.quoteVolume??0)-Number(a.quoteVolume??0));
    return list;
  },[data,query,category,favorites]);

  return <section className="market-board">
    <div className="market-toolbar">
      <div className="market-categories" role="tablist" aria-label="Market categories">
        {categories.map(x=><button type="button" role="tab" aria-selected={category===x} key={x} className={category===x?"selected":""} onClick={()=>setCategory(x)}>{x}</button>)}
      </div>
      <label className="market-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search coin name or symbol"/></label>
    </div>
    <div className="market-table-wrap"><table className="market-table"><thead><tr><th>Asset</th><th>Last price</th><th>24h change</th><th>24h volume</th><th>Market source</th><th></th></tr></thead><tbody>
      {rows.map(m=>{const up=Number(m.changePercent)>=0;return <tr key={m.symbol}>
        <td><div className="market-asset"><button type="button" className={favorites.includes(m.symbol)?"fav active":"fav"} aria-label={favorites.includes(m.symbol)?"Remove favorite":"Add favorite"} aria-pressed={favorites.includes(m.symbol)} onClick={()=>setFavorites(v=>v.includes(m.symbol)?v.filter(s=>s!==m.symbol):[...v,m.symbol])}><Star size={14} fill={favorites.includes(m.symbol)?"currentColor":"none"}/></button><span className="market-coin">{m.symbol==="BTCUSDT"?"₿":m.symbol==="ETHUSDT"?"◆":m.symbol==="BNBUSDT"?"B":m.symbol==="SOLUSDT"?"◎":"•"}</span><span><strong>{m.name}</strong><small>{m.symbol}</small></span></div></td>
        <td className="market-price">USD {Number(m.price).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:6})}</td>
        <td><span className={up?"market-up":"market-down"}>{up?<ArrowUp size={13}/>:<ArrowDown size={13}/>} {Math.abs(Number(m.changePercent)).toFixed(2)}%</span></td>
        <td>{m.quoteVolume?Number(m.quoteVolume).toLocaleString("en-US",{maximumFractionDigits:0})+" USDT":"—"}</td>
        <td><span className="source-label"><i/>{data?.source??"Public ticker"}</span></td>
        <td><Link className="trade-link" href={"/trade?symbol="+m.symbol}>Trade <TrendingUp size={13}/></Link></td>
      </tr>})}
      {!rows.length&&<tr><td colSpan={6} className="market-empty">{error||(data?(category==="Favorites"?"You haven't saved any favorites yet.":"No markets match this view."):"Connecting to market data…")}</td></tr>}
    </tbody></table></div>
    <div className="market-board-foot"><span>{data?"Last fetched "+new Date(data.fetchedAt).toLocaleTimeString():"Waiting for market data"}</span><span>{data?.source??"No source connected"}</span></div>
    <p className="market-disclaimer">Public Binance 24-hour ticker data. Hot and 24h volume views are ranked by reported quote volume; no market-cap or new-listing claims are inferred. This is not BinX liquidity, an executable quote, or a guarantee of available trading on BinX.</p>
  </section>;
}
