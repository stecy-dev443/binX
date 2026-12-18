import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await session.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    let { data: profile, error } = await admin
      .from("profiles")
      .select("id,customer_id,display_name,username,phone_number,country_code,avatar_url,role,created_at")
      .eq("id", user.id)
      .maybeSingle();

    // Older accounts may predate the signup profile trigger. Create their
    // customer row with the database-generated ID; never accept a client ID.
    if (!profile && !error) {
      const displayName = typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : null;
      const inserted = await admin.from("profiles")
        .insert({ id: user.id, display_name: displayName })
        .select("id,customer_id,display_name,username,phone_number,country_code,avatar_url,role,created_at")
        .single();
      profile = inserted.data;
      error = inserted.error;
    }

    if (error || !profile) {
      return NextResponse.json({ error: "Your customer profile is temporarily unavailable." }, { status: 503 });
    }

    return NextResponse.json({
      profile: {
        customerId: profile.customer_id,
        displayName: profile.display_name,
        username: profile.username,
        phoneNumber: profile.phone_number,
        countryCode: profile.country_code,
        avatarUrl: profile.avatar_url,
        email: user.email ?? null,
        createdAt: profile.created_at,
        accountType: "Personal",
        verificationStatus: "Check verification centre"
      }
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "Account service is temporarily unavailable." }, { status: 503 });
  }
}
