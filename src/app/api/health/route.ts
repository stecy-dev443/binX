import { NextResponse } from "next/server";
import { getDarajaReadiness } from "@/lib/payments/daraja";
import { getSupabaseReadiness } from "@/lib/supabase/readiness";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  let database: string = getSupabaseReadiness({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY
  });

  // A configured URL/key pair is not proof that the hosted database is reachable.
  // Probe a harmless reference table with the server-only client and expose only
  // a coarse status; never return credentials or provider/database error details.
  if (database === "configured-not-probed") {
    try {
      const { error } = await createSupabaseAdminClient()
        .from("currencies")
        .select("code")
        .limit(1);
      database = error ? "unavailable" : "connected";
    } catch {
      database = "unavailable";
    }
  }

  const daraja = getDarajaReadiness();
  const status = database === "connected" ? "ok" : "degraded";

  return NextResponse.json({
    status,
    service: "binx-web",
    environment: process.env.VERCEL_ENV ?? (process.env.NODE_ENV === "development" ? "development" : "unknown"),
    integrations: {
      database,
      daraja,
      trading: "disabled"
    },
    timestamp: new Date().toISOString()
  }, {
    status: status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" }
  });
}
