import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function authorizeAdmin() {
  const session = await createSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    return { response: NextResponse.json({ error: "Administrator MFA verification (AAL2) is required." }, { status: 403 }) };
  }

  const admin = createSupabaseAdminClient();
  const { data: profile, error } = await admin.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
  if (error || !profile || profile.staff_status !== "active" || !["admin", "finance_admin", "super_admin"].includes(profile.role)) {
    return { response: NextResponse.json({ error: "Administrator access denied." }, { status: 403 }) };
  }
  return { user, admin };
}

export async function GET() {
  try {
    const auth = await authorizeAdmin();
    if ("response" in auth) return auth.response;
    const { data, error } = await auth.admin.rpc("get_withdrawal_queue", { p_limit: 100 });
    if (error) throw error;
    return NextResponse.json({ withdrawals: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Administrator service is unavailable." }, { status: 503 });
  }
}