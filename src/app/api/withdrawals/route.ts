import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseMinorUnits } from "@/lib/finance/money";

export const dynamic = "force-dynamic";

const schema = z.object({
  walletAccountId: z.string().uuid(),
  amount: z.string().min(1).max(18),
  destinationPhone: z.string().regex(/^254(?:7|1)\d{8}$/),
  idempotencyKey: z.string().uuid()
});

export async function GET() {
  try {
    const session = await createSupabaseServerClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const admin = createSupabaseAdminClient();
    const [{ data, error }, { data: feeSettings, error: feeError }] = await Promise.all([
      admin.rpc("get_customer_withdrawals", { p_owner_id: user.id, p_limit: 30 }),
      admin.from("withdrawal_fee_settings").select("fee_minor,enabled").eq("currency_code", "KES").maybeSingle()
    ]);
    if (error || feeError) throw error ?? feeError;
    return NextResponse.json({
      withdrawals: data ?? [],
      fee: { enabled: Boolean(feeSettings?.enabled), feeMinor: String(feeSettings?.fee_minor ?? "0") }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Withdrawal history is unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const session = await createSupabaseServerClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    let body: unknown;
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid KES amount and Kenyan M-Pesa destination." }, { status: 400 });

    const admin = createSupabaseAdminClient();
    const { data: approvedKyc, error: kycError } = await admin.from("kyc_cases")
      .select("id").eq("user_id", user.id).eq("status", "approved")
      .or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
      .order("reviewed_at", { ascending: false }).limit(1).maybeSingle();
    if (kycError) return NextResponse.json({ error: "Identity verification could not be checked. Please try again later." }, { status: 503 });
    if (!approvedKyc) return NextResponse.json({ error: "Complete and receive approval for identity verification before requesting a withdrawal." }, { status: 403 });

    const { data: wallet, error: walletError } = await admin.from("wallet_accounts")
      .select("id,currency_code,status")
      .eq("id", parsed.data.walletAccountId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (walletError || !wallet) return NextResponse.json({ error: "Wallet account not found." }, { status: 404 });
    if (wallet.currency_code !== "KES" || wallet.status !== "active") {
      return NextResponse.json({ error: "M-Pesa withdrawals are currently available for active KES wallets only." }, { status: 400 });
    }

    let amountMinor: bigint;
    try { amountMinor = parseMinorUnits(parsed.data.amount, 2); } catch {
      return NextResponse.json({ error: "Amount must be a valid KES amount with up to two decimal places." }, { status: 400 });
    }
    if (amountMinor <= 0n) return NextResponse.json({ error: "Withdrawal amount must be greater than zero." }, { status: 400 });

    const { data: feeSettings, error: feeError } = await admin.from("withdrawal_fee_settings")
      .select("fee_minor,enabled").eq("currency_code", "KES").maybeSingle();
    if (feeError) {
      return NextResponse.json({ error: "KES withdrawal fee schedule could not be verified. Please try again later." }, { status: 503 });
    }
    if (!feeSettings?.enabled) {
      return NextResponse.json({ error: "KES withdrawal fee schedule is not enabled. Withdrawal requests are disabled until fees are approved." }, { status: 409 });
    }
    const feeMinor = BigInt(feeSettings.fee_minor);

    const { data: withdrawalId, error } = await admin.rpc("reserve_mpesa_withdrawal", {
      p_owner_id: user.id,
      p_wallet_account_id: wallet.id,
      p_amount_minor: amountMinor.toString(),
      p_fee_minor: feeMinor.toString(),
      p_destination_phone: parsed.data.destinationPhone,
      p_idempotency_key: parsed.data.idempotencyKey
    });
    if (error || !withdrawalId) return NextResponse.json({ error: "Withdrawal could not be reserved. Check available balance and wallet status." }, { status: 409 });

    const { data: savedRequest, error: savedError } = await admin.from("withdrawal_requests")
      .select("status").eq("id", withdrawalId).eq("owner_id", user.id).maybeSingle();
    if (savedError || !savedRequest) return NextResponse.json({ error: "Withdrawal status could not be confirmed." }, { status: 503 });
    const message = savedRequest.status === "reserved"
      ? "Funds reserved. Your request is waiting for administrator review; no payout has been sent."
      : "This idempotent request already exists with status: " + savedRequest.status + ".";

    return NextResponse.json({
      withdrawalRequestId: withdrawalId,
      status: savedRequest.status,
      message
    }, { status: savedRequest.status === "reserved" ? 201 : 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Withdrawal service is not configured or temporarily unavailable." }, { status: 503 });
  }
}