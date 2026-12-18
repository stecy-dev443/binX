import { NextResponse } from "next/server";
import { getDarajaReadiness } from "@/lib/payments/daraja";
import { getSupabaseReadiness } from "@/lib/supabase/readiness";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "binx-web",
    environment: process.env.VERCEL_ENV ?? (process.env.NODE_ENV === "development" ? "development" : "unknown"),
    integrations: {
      database: getSupabaseReadiness({
        url: process.env.NEXT_PUBLIC_SUPABASE_URL,
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY
      }),
      daraja: getDarajaReadiness(),
      trading: "disabled"
    },
    timestamp: new Date().toISOString()
  }, { headers: { "Cache-Control": "no-store" } });
}
