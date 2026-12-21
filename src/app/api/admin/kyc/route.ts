import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isKycWorkflowEnabled } from "@/lib/kyc/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getReviewer() {
  const session = await createSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") return { response: NextResponse.json({ error: "A verified authenticator session is required." }, { status: 403 }) };
  const service = createSupabaseAdminClient();
  const { data: profile } = await service.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.staff_status !== "active" || !["admin", "compliance_admin", "super_admin"].includes(profile.role)) {
    return { response: NextResponse.json({ error: "KYC review access denied." }, { status: 403 }) };
  }
  return { user, service };
}

export async function GET() {
  try {
    const actor = await getReviewer();
    if ("response" in actor) return actor.response;
    if (!isKycWorkflowEnabled(process.env.BINX_KYC_WORKFLOW_ENABLED)) {
      return NextResponse.json({ error: "KYC review is temporarily unavailable while the hosted verification schema is being reconciled." }, { status: 503 });
    }
    const { data, error } = await actor.service.from("kyc_cases")
      .select("id,user_id,full_legal_name,date_of_birth,identity_document_type,issuing_country,status,automation_status,automation_provider,automation_flags,document_object_paths,selfie_object_path,submitted_at")
      .in("status", ["pending", "needs_more_info"])
      .order("submitted_at", { ascending: true }).limit(100);
    if (error) throw error;
    const cases = await Promise.all((data ?? []).map(async item => {
      const paths = Array.isArray(item.document_object_paths) ? item.document_object_paths : [];
      const documents = await Promise.all(paths.filter((path): path is string => typeof path === "string").map(async path => {
        const { data: signed } = await actor.service.storage.from("binx-kyc-private").createSignedUrl(path, 300);
        return signed?.signedUrl ?? null;
      }));
      let selfieUrl: string | null = null;
      if (item.selfie_object_path) {
        const { data: signed } = await actor.service.storage.from("binx-kyc-private").createSignedUrl(item.selfie_object_path, 300);
        selfieUrl = signed?.signedUrl ?? null;
      }
      const identity = await actor.service.auth.admin.getUserById(item.user_id);
      return {
        ...item,
        customerEmail: identity.data.user?.email ?? null,
        documents: documents.filter((url): url is string => Boolean(url)),
        selfieUrl
      };
    }));
    return NextResponse.json({ cases }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "KYC review queue is unavailable." }, { status: 503 });
  }
}

const decisionSchema = z.object({
  caseId: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "needs_more_info"]),
  reason: z.string().trim().max(500).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    const actor = await getReviewer();
    if ("response" in actor) return actor.response;
    if (!isKycWorkflowEnabled(process.env.BINX_KYC_WORKFLOW_ENABLED)) {
      return NextResponse.json({ error: "KYC review is temporarily unavailable while the hosted verification schema is being reconciled." }, { status: 503 });
    }
    const parsed = decisionSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid KYC decision." }, { status: 400 });
    if (!parsed.data.reason) {
      return NextResponse.json({ error: "Add a reviewer reason before saving this decision." }, { status: 400 });
    }
    const { data, error } = await actor.service.rpc("review_kyc_case", {
      p_case_id: parsed.data.caseId,
      p_reviewer_id: actor.user.id,
      p_decision: parsed.data.decision,
      p_reason: parsed.data.reason ?? null
    });
    if (error) throw error;
    if (!data?.[0]) return NextResponse.json({ error: "This case has already been reviewed or is no longer available." }, { status: 409 });
    return NextResponse.json({ ok: true, status: data[0].case_status });
  } catch {
    return NextResponse.json({ error: "KYC decision could not be saved." }, { status: 503 });
  }
}
