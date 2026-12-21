import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const validSymbol = /^[A-Z0-9]{2,12}USDT$/;

async function currentUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : user };
}

async function publicPrice(symbol: string) {
  const response = await fetch(
    "https://data-api.binance.vision/api/v3/ticker/price?symbol=" + encodeURIComponent(symbol),
    { cache: "no-store", signal: AbortSignal.timeout(5000) }
  );
  if (!response.ok) throw new Error("No public reference quote is available for this market.");
  const quote = await response.json() as { price?: string; symbol?: string };
  const price = Number(quote.price);
  if (quote.symbol !== symbol || !Number.isFinite(price) || price <= 0) {
    throw new Error("The market returned an invalid reference quote.");
  }
  return price;
}

export async function GET() {
  try {
    const { supabase, user } = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in to use your private demo account." }, { status: 401 });
    const [{ data: account, error: accountError }, { data: trades, error: tradeError }, { data: orders, error: orderError }] = await Promise.all([
      supabase.from("demo_trading_accounts").select("usdt,btc,eth,asset_balances").eq("owner_id", user.id).maybeSingle(),
      supabase.from("demo_trading_trades").select("id,symbol,side,quantity,reference_price,quote_amount,execution_label,created_at").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("demo_trading_orders").select("id,symbol,side,order_type,quantity,trigger_price,status,filled_price,filled_at,created_at,updated_at").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(100)
    ]);
    if (accountError) throw accountError;
    if (tradeError) throw tradeError;
    if (orderError) throw orderError;
    return NextResponse.json({
      balances: account?.asset_balances ?? { USDT: account?.usdt ?? 10000, BTC: account?.btc ?? 0.1, ETH: account?.eth ?? 1 },
      trades: trades ?? [],
      orders: orders ?? [],
      mode: "DEMO",
      execution: "SIMULATED_PAPER_FILL"
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Demo account unavailable. Apply the latest database migration and retry." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in to place demo orders." }, { status: 401 });
    const body = await request.json() as {
      action?: unknown; symbol?: unknown; side?: unknown; quantity?: unknown;
      orderType?: unknown; triggerPrice?: unknown; orderId?: unknown; marketPrice?: unknown;
    };
    const action = body.action ?? "market";
    if (action === "cancel") {
      if (typeof body.orderId !== "string") return NextResponse.json({ error: "A valid order ID is required." }, { status: 400 });
      const { data, error } = await supabase.rpc("cancel_demo_pending_order", { p_order_id: body.orderId });
      if (error) return NextResponse.json({ error: error.message || "Order cancellation failed." }, { status: 400 });
      return NextResponse.json({ ...data, mode: "DEMO" });
    }
    const symbol = typeof body.symbol === "string" ? body.symbol.toUpperCase() : "";
    if (!validSymbol.test(symbol)) return NextResponse.json({ error: "Choose a supported USDT spot market." }, { status: 400 });
    if (action === "process") {
      const marketPrice = Number(body.marketPrice);
      if (!Number.isFinite(marketPrice) || marketPrice <= 0) return NextResponse.json({ error: "A valid public market reference is required." }, { status: 400 });
      const { data, error } = await supabase.rpc("process_demo_pending_orders", { p_symbol: symbol, p_market_price: marketPrice });
      if (error) return NextResponse.json({ error: "Pending demo orders could not be checked." }, { status: 400 });
      return NextResponse.json({ ...data, mode: "DEMO" });
    }
    const side = body.side === "buy" || body.side === "sell" ? body.side : "";
    const quantity = typeof body.quantity === "number" ? body.quantity : Number(body.quantity);
    if (!side || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000) {
      return NextResponse.json({ error: "Enter a valid order side and quantity." }, { status: 400 });
    }
    if (action === "pending") {
      const orderType = body.orderType === "limit" || body.orderType === "stop" ? body.orderType : "";
      const triggerPrice = Number(body.triggerPrice);
      if (!orderType || !Number.isFinite(triggerPrice) || triggerPrice <= 0 || triggerPrice > 10000000) {
        return NextResponse.json({ error: "Enter a valid limit or stop trigger price." }, { status: 400 });
      }
      const { data, error } = await supabase.rpc("submit_demo_pending_order", {
        p_symbol: symbol, p_side: side, p_order_type: orderType, p_quantity: quantity, p_trigger_price: triggerPrice
      });
      if (error) return NextResponse.json({ error: error.message || "Pending order could not be placed." }, { status: 400 });
      return NextResponse.json({ ...data, mode: "DEMO", execution: "PENDING_PAPER_ORDER" });
    }
    if (action !== "market") return NextResponse.json({ error: "Unsupported demo order action." }, { status: 400 });
    const referencePrice = await publicPrice(symbol);
    const { data, error } = await supabase.rpc("execute_demo_market_order", {
      p_symbol: symbol, p_side: side, p_quantity: quantity, p_reference_price: referencePrice
    });
    if (error) {
      const message = error.message.includes("Insufficient demo") ? error.message : error.message.includes("Quantity") ? error.message : "Demo order could not be completed.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ ...data, mode: "DEMO", execution: "SIMULATED_PAPER_FILL" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Demo order failed. Check the market feed and try again." }, { status: 503 });
  }
}
