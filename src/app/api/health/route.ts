import { NextResponse } from "next/server";
import { getDarajaReadiness } from "@/lib/payments/daraja";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "binx-web",
    environment: process.env.NODE_ENV ?? "unknown",
    integrations: {
      database: process.env.NEXT_PUBLIC_SUPABASE_URL ? "configured-not-probed" : "not-configured",
      daraja: getDarajaReadiness(),
      trading: "disabled"
    },
    timestamp: new Date().toISOString()
  }, { headers: { "Cache-Control": "no-store" } });
}
