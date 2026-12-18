import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const openWalletSchema = z.object({ currencyCode: z.string().regex(/^[A-Z]{3}$/) });

async function getAuthenticatedUser() {
  const sessionClient = await createSupabaseServerClient();
  const { data: { user }, error } = await sessionClient.auth.getUser();
  if (error || !user) return null;
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const admin = createSupabaseAdminClient();

    // Every customer receives a default KES wallet automatically on first wallet access.
    // open_wallet_account is idempotent, so this is safe on every refresh/login.
    const { error: provisionError } = await admin.rpc("open_wallet_account", {
      p_owner_id: user.id,
      p_currency_code: "KES"
    });
    if (provisionError) throw provisionError;

    const { data, error } = await admin.rpc("get_wallet_balances", { p_owner_id: user.id });
    if (error) throw error;
    return NextResponse.json({ wallets: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Wallet service is not configured or temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    let body: unknown;
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const parsed = openWalletSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Select a valid currency code." }, { status: 400 });

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("open_wallet_account", {
      p_owner_id: user.id,
      p_currency_code: parsed.data.currencyCode
    });
    if (error) return NextResponse.json({ error: "Wallet could not be opened. Check that the currency is enabled." }, { status: 400 });
    return NextResponse.json({ walletAccountId: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Wallet service is not configured or temporarily unavailable." }, { status: 503 });
  }
}
