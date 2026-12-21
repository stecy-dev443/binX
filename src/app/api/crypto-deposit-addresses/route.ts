import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await session.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("crypto_deposit_addresses")
      .select("id,asset_code,network_code,address,memo_label,provider,verified_at")
      .eq("is_active", true)
      .not("verified_at", "is", null)
      .or(`owner_id.eq.${user.id},owner_id.is.null`)
      .order("asset_code", { ascending: true });

    if (error) return NextResponse.json({ error: "Crypto deposit addresses are not available." }, { status: 503 });
    return NextResponse.json({ addresses: data ?? [] }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "Crypto deposit address service is temporarily unavailable." }, { status: 503 });
  }
}
