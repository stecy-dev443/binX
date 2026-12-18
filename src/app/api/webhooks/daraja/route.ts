import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidDarajaCallbackToken, queryStkPush } from "@/lib/payments/daraja";

export const dynamic = "force-dynamic";

type CallbackItem = { Name?: string; Value?: string | number };
type StkCallback = {
  MerchantRequestID?: string;
  CheckoutRequestID?: string;
  ResultCode?: number | string;
  ResultDesc?: string;
  CallbackMetadata?: { Item?: CallbackItem[] };
};

function acknowledgement() {
  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isValidDarajaCallbackToken(request.nextUrl.searchParams.get("token"), process.env.DARAJA_CALLBACK_TOKEN)) {
    return NextResponse.json({ error: "Unauthorized payment callback." }, { status: 401 });
  }

  let payload: unknown;
  try { payload = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid callback payload." }, { status: 400 });
  }

  const callback = (payload as { Body?: { stkCallback?: StkCallback } })?.Body?.stkCallback;
  const checkoutId = callback?.CheckoutRequestID;
  const merchantId = callback?.MerchantRequestID;
  if (!checkoutId || !merchantId) return NextResponse.json({ error: "Missing Daraja request identifiers." }, { status: 400 });

  try {
    const admin = createSupabaseAdminClient();
    const { data: intent, error } = await admin.from("deposit_intents")
      .select("id,owner_id,requested_amount_minor,phone_number,merchant_request_id,checkout_request_id,status")
      .eq("checkout_request_id", checkoutId)
      .maybeSingle();

    // Unknown callbacks are acknowledged but never create or credit a deposit.
    if (error) return NextResponse.json({ error: "Deposit intent lookup is temporarily unavailable." }, { status: 503 });
    if (!intent) return acknowledgement();
    // Correlate both provider identifiers before any state mutation or query.
    if (merchantId !== intent.merchant_request_id) {
      return NextResponse.json({ error: "Payment callback identifiers do not match." }, { status: 403 });
    }
    if (intent.status === "reconciled") return acknowledgement();
    if (intent.status !== "submitted") return acknowledgement();

    const { error: callbackSaveError } = await admin.from("deposit_intents").update({
      callback_received_at: new Date().toISOString(),
      provider_result_code: String(callback?.ResultCode ?? "unknown")
    }).eq("id", intent.id);
    if (callbackSaveError) return NextResponse.json({ error: "Callback could not be durably recorded." }, { status: 503 });

    // The callback result is a notification only. Query Daraja for the saved
    // CheckoutRequestID before accepting success or failure as authoritative.
    const status = await queryStkPush(checkoutId);
    if (status.responseCode !== "0" || status.resultCode === null) {
      return NextResponse.json({ error: "Provider status verification is temporarily unavailable." }, { status: 503 });
    }
    if (status.resultCode !== "0") {
      const { error: failError } = await admin.rpc("fail_deposit_intent", {
        p_deposit_intent_id: intent.id,
        p_reason: status.resultDescription ?? "Provider query did not confirm payment",
        p_result_code: status.resultCode
      });
      if (failError) return NextResponse.json({ error: "Failed payment status could not be recorded." }, { status: 503 });
      return acknowledgement();
    }

    const metadata = Object.fromEntries((callback?.CallbackMetadata?.Item ?? []).map(item => [item.Name ?? "", String(item.Value ?? "")]));
    const amountKes = Number(metadata.Amount);
    const phoneNumber = metadata.PhoneNumber ?? "";
    const receiptNumber = metadata.MpesaReceiptNumber ?? "";
    const amountMinor = Number.isSafeInteger(amountKes) && amountKes > 0 ? amountKes * 100 : -1;

    if (amountMinor !== Number(intent.requested_amount_minor) ||
        phoneNumber !== intent.phone_number ||
        !receiptNumber) {
      // Do not let an unauthenticated callback mark a real deposit failed.
      // Keep it pending for manual reconciliation and never credit it.
      return NextResponse.json({ error: "Callback metadata mismatch; manual reconciliation required." }, { status: 503 });
    }

    const { error: postingError } = await admin.rpc("record_verified_deposit", {
      p_checkout_request_id: checkoutId,
      p_merchant_request_id: merchantId,
      p_amount_minor: amountMinor,
      p_phone_number: phoneNumber,
      p_receipt_number: receiptNumber
    });
    if (postingError) {
      return NextResponse.json({ error: "Payment received but ledger reconciliation requires support review." }, { status: 503 });
    }
    return acknowledgement();
  } catch {
    return NextResponse.json({ error: "Callback verification is temporarily unavailable." }, { status: 503 });
  }
}