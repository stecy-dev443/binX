import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isKycWorkflowEnabled } from "@/lib/kyc/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const documentTypes = ["national_id", "passport"] as const;
const documentMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const selfieMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);


async function hasValidFileSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png") return [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((v,i) => bytes[i] === v);
  if (file.type === "image/webp") return String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (file.type === "application/pdf") return String.fromCharCode(...bytes.slice(0,5)) === "%PDF-";
  return false;
}

async function getCustomer() {
  const session = await createSupabaseServerClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return null;
  return { user, service: createSupabaseAdminClient() };
}

function isAdult(dateValue: string) {
  const date = new Date(dateValue + "T00:00:00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateValue) return false;
  const today = new Date();
  let age = today.getUTCFullYear() - date.getUTCFullYear();
  const beforeBirthday = today.getUTCMonth() < date.getUTCMonth()
    || (today.getUTCMonth() === date.getUTCMonth() && today.getUTCDate() < date.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 18 && date.getTime() < Date.now();
}

export async function GET() {
  try {
    const actor = await getCustomer();
    if (!actor) return NextResponse.json({ error: "Sign in to view identity verification." }, { status: 401 });
    const { data, error } = await actor.service.from("kyc_cases")
      .select("id,status,identity_document_type,issuing_country,submitted_at,reviewed_at,review_reason,expires_at,automation_status")
      .eq("user_id", actor.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    const currentCase = data && data.status === "approved" && data.expires_at && new Date(data.expires_at).getTime() <= Date.now()
      ? { ...data, status: "expired" }
      : data;
    return NextResponse.json({ case: currentCase ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Identity verification status is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const uploadedPaths: string[] = [];
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const actor = await getCustomer();
    if (!actor) return NextResponse.json({ error: "Sign in before submitting identity documents." }, { status: 401 });
    if (!isKycWorkflowEnabled(process.env.BINX_KYC_WORKFLOW_ENABLED)) {
      return NextResponse.json({ error: "Identity verification submissions are temporarily unavailable. Please try again later." }, { status: 503 });
    }

    const form = await request.formData();
    const schema = z.object({
      fullLegalName: z.string().trim().min(2).max(120),
      dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      documentType: z.enum(documentTypes),
      issuingCountry: z.string().regex(/^[A-Z]{2}$/),
      consent: z.literal("true")
    });
    const parsed = schema.safeParse({
      fullLegalName: form.get("fullLegalName"),
      dateOfBirth: form.get("dateOfBirth"),
      documentType: form.get("documentType"),
      issuingCountry: form.get("issuingCountry"),
      consent: form.get("consent")
    });
    if (!parsed.success) return NextResponse.json({ error: "Enter your legal name, date of birth, document type and issuing country." }, { status: 400 });
    if (!isAdult(parsed.data.dateOfBirth)) return NextResponse.json({ error: "You must be at least 18 and enter a valid date of birth." }, { status: 400 });

    const document = form.get("identityDocument");
    const selfie = form.get("selfie");
    if (!(document instanceof File) || document.size === 0 || !documentMimeTypes.has(document.type) || document.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Upload a valid ID or passport image/PDF no larger than 2 MB." }, { status: 400 });
    }
    if (!(selfie instanceof File) || selfie.size === 0 || !selfieMimeTypes.has(selfie.type) || selfie.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Upload a clear selfie image (JPG, PNG or WebP) no larger than 2 MB." }, { status: 400 });
    }

    if (document.size + selfie.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: "The combined upload must be no larger than 4 MB." }, { status: 400 });
    }
    if (!(await hasValidFileSignature(document)) || !(await hasValidFileSignature(selfie))) {
      return NextResponse.json({ error: "The selected file content does not match its file type. Please choose a valid document and selfie." }, { status: 400 });
    }

    const { data: latest, error: latestError } = await actor.service.from("kyc_cases")
      .select("id,status,expires_at,document_object_paths,selfie_object_path")
      .eq("user_id", actor.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (latestError) throw latestError;
    if (latest?.status === "approved" && (!latest.expires_at || new Date(latest.expires_at).getTime() > Date.now())) return NextResponse.json({ error: "Your identity is already verified." }, { status: 409 });
    if (latest?.status === "pending") return NextResponse.json({ error: "Your documents are already under review. You can submit again when the review team requests more information." }, { status: 409 });
    if (latest && !["needs_more_info", "rejected", "expired"].includes(latest.status) && !(latest.status === "approved" && latest.expires_at && new Date(latest.expires_at).getTime() <= Date.now())) {
      return NextResponse.json({ error: "This account is not currently eligible to submit another verification case." }, { status: 409 });
    }

    const bucket = actor.service.storage.from("binx-kyc-private");
    const folder = actor.user.id + "/" + crypto.randomUUID();
    const extensionFor = (mime: string) => mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const documentPath = folder + "/identity." + extensionFor(document.type);
    const selfiePath = folder + "/selfie." + extensionFor(selfie.type);

    const docUpload = await bucket.upload(documentPath, document, { contentType: document.type, upsert: false });
    if (docUpload.error) throw docUpload.error;
    uploadedPaths.push(documentPath);
    const selfieUpload = await bucket.upload(selfiePath, selfie, { contentType: selfie.type, upsert: false });
    if (selfieUpload.error) throw selfieUpload.error;
    uploadedPaths.push(selfiePath);

    const { data: saved, error: saveError } = await actor.service.rpc("submit_kyc_case", {
      p_user_id: actor.user.id,
      p_full_legal_name: parsed.data.fullLegalName,
      p_date_of_birth: parsed.data.dateOfBirth,
      p_identity_document_type: parsed.data.documentType,
      p_issuing_country: parsed.data.issuingCountry,
      p_document_paths: [documentPath],
      p_selfie_path: selfiePath,
      p_consented_at: new Date().toISOString(),
      p_consent_version: "binx-kyc-consent-v1"
    });
    if (saveError || !saved?.[0]) throw saveError ?? new Error("KYC case was not saved.");

    if (latest?.status === "needs_more_info") {
      const oldPaths = [
        ...(Array.isArray(latest.document_object_paths) ? latest.document_object_paths.filter((v): v is string => typeof v === "string") : []),
        ...(latest.selfie_object_path ? [latest.selfie_object_path] : [])
      ];
      if (oldPaths.length) await bucket.remove(oldPaths);
    }

    return NextResponse.json({ ok: true, case: { id: saved[0].case_id, status: saved[0].case_status } }, {
      status: 201, headers: { "Cache-Control": "no-store" }
    });
  } catch {
    if (uploadedPaths.length) {
      try { const actor = await getCustomer(); if (actor) await actor.service.storage.from("binx-kyc-private").remove(uploadedPaths); } catch {}
    }
    return NextResponse.json({ error: "Your verification could not be submitted. Please try again later." }, { status: 503 });
  }
}
