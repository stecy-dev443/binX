import {ExchangeNav} from "@/components/exchange-nav";
import {ExchangeTerminal} from "@/components/exchange-terminal";
export const metadata={title:"Spot Trading | BinX",description:"BinX exchange terminal preview with public reference market data."};
export default function TradePage(){return <><ExchangeNav/><div className="bx-trade-shell"><ExchangeTerminal/></div></>;}
