import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Invalid deposit ID." }, { status: 400 });
    const session = await createSupabaseServerClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("deposit_intents")
      .select("id,status,requested_amount_minor,requested_currency,provider_reference,failure_reason,created_at")
      .eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Deposit not found." }, { status: 404 });
    return NextResponse.json({
      id: data.id,
      depositIntentId: data.id,
      status: data.status,
      amountMinor: String(data.requested_amount_minor),
      currency: data.requested_currency,
      receiptNumber: data.provider_reference,
      failureReason: data.failure_reason,
      createdAt: data.created_at
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Deposit status is unavailable." }, { status: 503 });
  }
}