import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const validSymbol = /^[A-Z0-9]{2,12}USDT$/;
async function currentUser() {
 const supabase = await createSupabaseServerClient();
 const { data: { user }, error } = await supabase.auth.getUser();
 return { supabase, user: error ? null : user };
}
export async function GET() {
 try {
  const {supabase,user}=await currentUser();
  if(!user)return NextResponse.json({error:"Sign in to use your private demo account."},{status:401});
  const [{data:account,error:ae},{data:trades,error:te}]=await Promise.all([
   supabase.from("demo_trading_accounts").select("usdt,btc,eth,asset_balances").eq("owner_id",user.id).maybeSingle(),
   supabase.from("demo_trading_trades").select("id,symbol,side,quantity,reference_price,quote_amount,execution_label,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(100)
  ]);
  if(ae)throw ae;if(te)throw te;
  return NextResponse.json({balances:account?.asset_balances??{USDT:account?.usdt??10000,BTC:account?.btc??0.1,ETH:account?.eth??1},trades:trades??[],mode:"DEMO",execution:"SIMULATED_PAPER_FILL"},{headers:{"Cache-Control":"no-store"}});
 } catch { return NextResponse.json({error:"Demo account unavailable. Apply the latest database migration and retry."},{status:503}); }
}
export async function POST(request:NextRequest) {
 try {
  const {supabase,user}=await currentUser();
  if(!user)return NextResponse.json({error:"Sign in to place demo orders."},{status:401});
  const body=await request.json() as {symbol?:unknown;side?:unknown;quantity?:unknown};
  const symbol=typeof body.symbol==="string"?body.symbol.toUpperCase():"";
  const side=body.side==="buy"||body.side==="sell"?body.side:"";
  const quantity=typeof body.quantity==="number"?body.quantity:Number(body.quantity);
  if(!validSymbol.test(symbol)||!side||!Number.isFinite(quantity)||quantity<=0||quantity>1000000)return NextResponse.json({error:"Enter a valid USDT spot market order."},{status:400});
  const response=await fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol="+encodeURIComponent(symbol),{cache:"no-store",signal:AbortSignal.timeout(5000)});
  if(!response.ok)return NextResponse.json({error:"No public reference quote is available for this market."},{status:503});
  const quote=await response.json() as {price?:string;symbol?:string};
  const referencePrice=Number(quote.price);
  if(quote.symbol!==symbol||!Number.isFinite(referencePrice)||referencePrice<=0)return NextResponse.json({error:"The market returned an invalid reference quote."},{status:503});
  const {data,error}=await supabase.rpc("execute_demo_market_order",{p_symbol:symbol,p_side:side,p_quantity:quantity,p_reference_price:referencePrice});
  if(error){const message=error.message.includes("Insufficient demo")?error.message:error.message.includes("Quantity")?error.message:"Demo order could not be completed.";return NextResponse.json({error:message},{status:400});}
  return NextResponse.json({...data,mode:"DEMO",execution:"SIMULATED_PAPER_FILL"});
 } catch { return NextResponse.json({error:"Demo order failed. Check the market feed and try again."},{status:503}); }
}
