import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  decision: z.enum(["approve", "reject", "cancel"]),
  reason: z.string().max(500).optional()
});

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const { id } = await context.params;
    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) return NextResponse.json({ error: "Invalid withdrawal ID." }, { status: 400 });

    let body: unknown;
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid review decision." }, { status: 400 });
    if (parsed.data.decision !== "approve" && !parsed.data.reason?.trim()) {
      return NextResponse.json({ error: "A reason is required when rejecting or cancelling a withdrawal." }, { status: 400 });
    }

    const session = await createSupabaseServerClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance?.currentLevel !== "aal2") return NextResponse.json({ error: "Administrator MFA verification (AAL2) is required." }, { status: 403 });

    const admin = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await admin.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
    if (profileError || !profile || profile.staff_status !== "active" || !["admin", "finance_admin", "super_admin"].includes(profile.role)) {
      return NextResponse.json({ error: "Administrator access denied." }, { status: 403 });
    }

    const { data, error } = await admin.rpc("review_withdrawal", {
      p_withdrawal_id: id,
      p_admin_id: user.id,
      p_decision: parsed.data.decision,
      p_reason: parsed.data.reason?.trim() || null
    });
    if (error) return NextResponse.json({ error: "Withdrawal review could not be completed." }, { status: 409 });
    return NextResponse.json({ status: data });
  } catch {
    return NextResponse.json({ error: "Administrator service is unavailable." }, { status: 503 });
  }
}