/**
 * Deterministic price-time-priority matching core.
 * All prices and quantities are integer ticks/lots; no floating point.
 * Callers must reserve funds and persist fills/book state transactionally.
 */
export type OrderSide = "buy" | "sell";
export type OrderType = "limit" | "market";
export type TimeInForce = "GTC" | "IOC" | "FOK";
export type RestingOrder = { id:string; ownerId:string; side:OrderSide; priceTicks:bigint; originalLots:bigint; remainingLots:bigint; sequence:bigint };
export type IncomingOrder = { id:string; ownerId:string; side:OrderSide; type:OrderType; quantityLots:bigint; limitPriceTicks?:bigint; timeInForce:TimeInForce; sequence:bigint };
export type TradeFill = { makerOrderId:string; takerOrderId:string; makerOwnerId:string; takerOwnerId:string; priceTicks:bigint; quantityLots:bigint };
export type MatchingResult = { status:"filled"|"partially_filled"|"resting"|"cancelled"|"rejected"; fills:TradeFill[]; bids:RestingOrder[]; asks:RestingOrder[]; restingOrder:RestingOrder|null; executedLots:bigint; remainingLots:bigint; reason?:string };

function positive(value:bigint,label:string){if(value<=0n)throw new Error(label+" must be a positive integer.");}
function priority(a:RestingOrder,b:RestingOrder,side:OrderSide){if(a.priceTicks!==b.priceTicks)return side==="buy"?(a.priceTicks>b.priceTicks?-1:1):(a.priceTicks<b.priceTicks?-1:1);return a.sequence<b.sequence?-1:a.sequence>b.sequence?1:a.id.localeCompare(b.id);}
function sorted(items:RestingOrder[],side:OrderSide){return items.slice().sort((a,b)=>priority(a,b,side));}
function crosses(order:IncomingOrder,maker:RestingOrder){if(order.type==="market")return true;return order.side==="buy"?maker.priceTicks<=order.limitPriceTicks!:maker.priceTicks>=order.limitPriceTicks!;}
function validateBook(bids:RestingOrder[],asks:RestingOrder[]){
 const ids=new Set<string>();
 for(const o of [...bids,...asks]){if(!o.id||!o.ownerId||ids.has(o.id))throw new Error("Invalid or duplicate resting order.");ids.add(o.id);if(o.remainingLots<=0n||o.originalLots<o.remainingLots||o.priceTicks<=0n)throw new Error("Invalid resting order values.");}
 if(bids.some(o=>o.side!=="buy")||asks.some(o=>o.side!=="sell"))throw new Error("Order is stored on the wrong side of the book.");
}
function preflight(order:IncomingOrder,makers:RestingOrder[]){let lots=0n;for(const maker of makers){if(!crosses(order,maker))break;if(maker.ownerId===order.ownerId)return{lots,selfTrade:true};lots+=maker.remainingLots;if(lots>=order.quantityLots)return{lots:order.quantityLots,selfTrade:false};}return{lots,selfTrade:false};}

export function matchOrder(bidsInput:RestingOrder[],asksInput:RestingOrder[],order:IncomingOrder):MatchingResult{
 if(!order.id||!order.ownerId)throw new Error("An order ID and owner are required.");
 positive(order.quantityLots,"Order quantity");if(order.sequence<0n)throw new Error("Order sequence cannot be negative.");
 if(order.type==="limit"){if(order.limitPriceTicks===undefined)throw new Error("A limit order requires a limit price.");positive(order.limitPriceTicks,"Limit price");}
 else if(order.limitPriceTicks!==undefined)throw new Error("A market order must not include a limit price.");
 if(order.type==="market"&&order.timeInForce==="GTC")throw new Error("Market orders cannot rest on the book; use IOC or FOK.");
 validateBook(bidsInput,asksInput);if([...bidsInput,...asksInput].some(o=>o.id===order.id))throw new Error("Order ID already exists in the book.");
 const bids=sorted(bidsInput,"buy"),asks=sorted(asksInput,"sell"),opposite=order.side==="buy"?asks:bids;
 const check=preflight(order,opposite);
 if(order.timeInForce==="FOK"&&(check.lots<order.quantityLots||check.selfTrade))return{status:"cancelled",fills:[],bids,asks,restingOrder:null,executedLots:0n,remainingLots:order.quantityLots,reason:check.selfTrade?"Self-trade prevention cancelled the incoming order.":"FOK order could not be filled completely."};
 if(check.selfTrade)return{status:"cancelled",fills:[],bids,asks,restingOrder:null,executedLots:0n,remainingLots:order.quantityLots,reason:"Self-trade prevention cancelled the incoming order."};
 let remaining=order.quantityLots;const fills:TradeFill[]=[];const updated:RestingOrder[]=[];
 for(const maker of opposite){if(remaining===0n||!crosses(order,maker)){updated.push(maker);continue;}const qty=maker.remainingLots<remaining?maker.remainingLots:remaining;
  fills.push({makerOrderId:maker.id,takerOrderId:order.id,makerOwnerId:maker.ownerId,takerOwnerId:order.ownerId,priceTicks:maker.priceTicks,quantityLots:qty});
  remaining-=qty;const makerLeft=maker.remainingLots-qty;if(makerLeft>0n)updated.push({...maker,remainingLots:makerLeft});
 }
 const nextBids=order.side==="buy"?bids:updated,nextAsks=order.side==="buy"?updated:asks;
 const executed=order.quantityLots-remaining;let resting:RestingOrder|null=null;
 if(remaining>0n&&order.type==="limit"&&order.timeInForce==="GTC"){resting={id:order.id,ownerId:order.ownerId,side:order.side,priceTicks:order.limitPriceTicks!,originalLots:order.quantityLots,remainingLots:remaining,sequence:order.sequence};if(order.side==="buy")nextBids.push(resting);else nextAsks.push(resting);}
 const status:MatchingResult["status"]=remaining===0n?"filled":executed>0n?"partially_filled":resting?"resting":"cancelled";
 return{status,fills,bids:sorted(nextBids,"buy"),asks:sorted(nextAsks,"sell"),restingOrder:resting,executedLots:executed,remainingLots:remaining,reason:remaining>0n&&!resting?"Unfilled remainder cancelled by time-in-force.":undefined};
}
export function calculateFeeMinor(grossQuoteMinor:bigint,feeBasisPoints:bigint){if(grossQuoteMinor<0n)throw new Error("Gross amount cannot be negative.");if(feeBasisPoints<0n||feeBasisPoints>10000n)throw new Error("Fee basis points must be between 0 and 10000.");return(grossQuoteMinor*feeBasisPoints+9999n)/10000n;}
