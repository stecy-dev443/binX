import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseMinorUnits } from "@/lib/finance/money";

export const dynamic = "force-dynamic";

async function getActor() {
  const session = await createSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    return { response: NextResponse.json({ error: "Complete authenticator verification first." }, { status: 403 }) };
  }

  const service = createSupabaseAdminClient();
  const { data: profile, error } = await service.from("profiles")
    .select("role,staff_status").eq("id", user.id).maybeSingle();
  if (error || !profile || profile.staff_status !== "active" || !["admin", "finance_admin", "super_admin"].includes(profile.role)) {
    return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  }
  return { user, service };
}

export async function GET() {
  try {
    const actor = await getActor();
    if ("response" in actor) return actor.response;
    const { data, error } = await actor.service.from("withdrawal_fee_settings")
      .select("fee_minor,enabled").eq("currency_code", "KES").maybeSingle();
    if (error) throw error;
    return NextResponse.json({
      fee: { enabled: Boolean(data?.enabled), feeMinor: String(data?.fee_minor ?? "0") }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Withdrawal fee settings are unavailable." }, { status: 503 });
  }
}

const schema = z.object({
  feeKes: z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
  enabled: z.boolean(),
  ownerApproved: z.boolean().default(false)
});

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }

    const actor = await getActor();
    if ("response" in actor) return actor.response;

    let body: unknown;
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid KES fee and status." }, { status: 400 });

    if (parsed.data.enabled && !parsed.data.ownerApproved) {
      return NextResponse.json({ error: "Owner approval must be confirmed before enabling KES withdrawals." }, { status: 400 });
    }

    const feeMinor = parseMinorUnits(parsed.data.feeKes, 2);
    if (feeMinor < 0n || feeMinor > 100000000n) {
      return NextResponse.json({ error: "Fee is outside the permitted range." }, { status: 400 });
    }

    const { error } = await actor.service.rpc("set_withdrawal_fee", {
      p_currency_code: "KES",
      p_fee_minor: feeMinor.toString(),
      p_enabled: parsed.data.enabled,
      p_admin_id: actor.user.id
    });
    if (error) throw error;

    return NextResponse.json({
      ok: true,
      fee: { enabled: parsed.data.enabled, feeMinor: feeMinor.toString() }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Withdrawal fee settings could not be saved." }, { status: 503 });
  }
}
