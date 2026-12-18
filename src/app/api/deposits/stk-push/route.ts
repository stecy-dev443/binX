import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { initiateStkPush } from "@/lib/payments/daraja";

export const dynamic = "force-dynamic";

function publicPaymentError(cause: unknown): string {
  if (!(cause instanceof Error)) return "The M-Pesa service is temporarily unavailable. Please try again later.";
  const message = cause.message.trim();
  const safePrefixes = ["Daraja ", "Safaricom ", "Phone number ", "M-Pesa ", "Account reference ", "Transaction description "];
  if (safePrefixes.some(prefix => message.startsWith(prefix))) return message.slice(0, 260);
  return "Safaricom could not be reached. Check the Daraja configuration and try again. No wallet balance was credited.";
}

const schema = z.object({
  phoneNumber: z.string().regex(/^254(?:7|1)\d{8}$/),
  amountKes: z.number().int().min(1).max(150000),
  idempotencyKey: z.string().uuid()
});

export async function POST(request: NextRequest) {
  try {
    const requestOrigin = request.headers.get("origin");
    if (requestOrigin && requestOrigin !== new URL(request.url).origin) {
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
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid Kenyan phone number and whole KES amount." }, { status: 400 });

    const admin = createSupabaseAdminClient();
    const amountMinor = parsed.data.amountKes * 100;
    const { data: intentId, error: createError } = await admin.rpc("create_deposit_intent", {
      p_owner_id: user.id,
      p_amount_minor: amountMinor,
      p_phone_number: parsed.data.phoneNumber,
      p_idempotency_key: parsed.data.idempotencyKey
    });
    if (createError || !intentId) return NextResponse.json({ error: "Deposit intent could not be created." }, { status: 409 });

    const { data: claimed, error: claimError } = await admin.rpc("claim_deposit_intent", { p_deposit_intent_id: intentId });
    if (claimError) return NextResponse.json({ error: "Deposit request could not be claimed." }, { status: 409 });
    if (!claimed) {
      const { data: existing } = await admin.from("deposit_intents").select("id,status,checkout_request_id").eq("id", intentId).eq("owner_id", user.id).maybeSingle();
      return NextResponse.json({
        depositIntentId: intentId,
        checkoutRequestId: existing?.checkout_request_id ?? null,
        status: existing?.status ?? "initiating",
        message: "This idempotent deposit request already exists. Do not submit it again."
      }, { status: 202, headers: { "Cache-Control": "no-store" } });
    }

    try {
      const stk = await initiateStkPush({
        phoneNumber: parsed.data.phoneNumber,
        amountKes: parsed.data.amountKes,
        accountReference: "BX" + intentId.replace(/-/g, "").slice(0, 10),
        transactionDesc: "BinX Deposit"
      });
      const { error: attachError } = await admin.rpc("attach_stk_push_result", {
        p_deposit_intent_id: intentId,
        p_merchant_request_id: stk.merchantRequestId,
        p_checkout_request_id: stk.checkoutRequestId
      });
      if (attachError) {
        return NextResponse.json({ error: "Daraja accepted the request but the reference could not be saved. Contact support; do not retry this deposit.", depositIntentId: intentId }, { status: 503 });
      }
      return NextResponse.json({
        depositIntentId: intentId,
        checkoutRequestId: stk.checkoutRequestId,
        status: "submitted",
        message: "STK Push sent. Payment is pending provider verification."
      }, { status: 202, headers: { "Cache-Control": "no-store" } });
    } catch (cause) {
      const safeMessage = publicPaymentError(cause);
      console.error("[binx][daraja][stk-push] initiation failed", {
        errorName: cause instanceof Error ? cause.name : "UnknownError",
        safeMessage
      });
      await admin.rpc("fail_deposit_intent", {
        p_deposit_intent_id: intentId,
        p_reason: safeMessage.slice(0, 180),
        p_result_code: null
      });
      return NextResponse.json({ error: safeMessage, depositIntentId: intentId }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  } catch (cause) {
    console.error("[binx][daraja][stk-push] request failed before provider handoff", {
      errorName: cause instanceof Error ? cause.name : "UnknownError"
    });
    return NextResponse.json({ error: "Deposit service is not configured or temporarily unavailable. No wallet balance was credited." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}