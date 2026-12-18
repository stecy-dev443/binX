import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getActor() {
  const session = await createSupabaseServerClient();
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    return { response: NextResponse.json({ error: "A verified authenticator session is required." }, { status: 403 }) };
  }
  const service = createSupabaseAdminClient();
  const { data: profile } = await service.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.staff_status !== "active" || !["admin", "super_admin"].includes(profile.role)) {
    return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  }
  return { user, profile, service };
}

const inviteSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(["admin", "finance_admin", "compliance_admin", "support"]),
});

export async function GET() {
  try {
    const actor = await getActor();
    if ("response" in actor) return actor.response;
    let query = actor.service.from("staff_invitations")
      .select("id,email,role,status,auth_user_id,created_at,accepted_at,revoked_at")
      .order("created_at", { ascending: false }).limit(200);
    if (actor.profile.role !== "super_admin") query = query.neq("role", "admin");
    const { data, error } = await query;
    if (error) throw error;
    const ids = (data ?? []).map(row => row.auth_user_id).filter((id): id is string => Boolean(id));
    const statusById = new Map<string, string>();
    if (ids.length) {
      const { data: profiles } = await actor.service.from("profiles").select("id,staff_status").in("id", ids);
      for (const profile of profiles ?? []) statusById.set(profile.id, profile.staff_status);
    }
    return NextResponse.json({
      invitations: (data ?? []).map(row => ({
        ...row,
        staff_status: row.auth_user_id ? statusById.get(row.auth_user_id) ?? "pending" : "pending",
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load staff records." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const actor = await getActor();
    if ("response" in actor) return actor.response;
    const parsed = inviteSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and staff role." }, { status: 400 });
    const email = parsed.data.email.toLowerCase();
    const role = parsed.data.role;
    if (role === "admin" && actor.profile.role !== "super_admin") {
      return NextResponse.json({ error: "That staff appointment is not available." }, { status: 403 });
    }

    const { data: existing } = await actor.service.from("staff_invitations")
      .select("id,status,auth_user_id,role").ilike("email", email).maybeSingle();
    if (existing && (existing.status !== "invited" || existing.auth_user_id)) {
      return NextResponse.json({ error: "This email already has an accepted, linked or closed staff invitation." }, { status: 409 });
    }

    let invitationId = existing?.id ?? "";
    let createdHere = false;
    if (!existing) {
      const { data: invitation, error: insertError } = await actor.service.from("staff_invitations")
        .insert({ email, role, invited_by: actor.user.id, status: "invited" })
        .select("id").single();
      if (insertError || !invitation) throw insertError ?? new Error("Could not create invitation.");
      invitationId = invitation.id;
      createdHere = true;
    } else if (existing.role !== role) {
      return NextResponse.json({ error: "The existing invitation has a different role. Ask the Super Admin to review it." }, { status: 409 });
    }

    const { data: invited, error: inviteError } = await actor.service.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${request.nextUrl.origin}/auth/callback`,
    });
    if (inviteError || !invited.user) {
      if (createdHere) await actor.service.from("staff_invitations").delete().eq("id", invitationId);
      return NextResponse.json({ error: inviteError?.message ?? "The invitation could not be sent." }, { status: 400 });
    }

    await actor.service.from("staff_invitations").update({ auth_user_id: invited.user.id }).eq("id", invitationId);
    await actor.service.from("audit_events").insert({
      actor_id: actor.user.id, action: "staff.invited", target_type: "staff_invitation",
      target_id: invitationId, details: { role, email },
    });
    return NextResponse.json({
      ok: true, invitationId,
      message: "Invitation sent. The role activates after the invite is accepted and the email is confirmed.",
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "The staff invitation could not be completed." }, { status: 500 });
  }
}

const changeSchema = z.object({
  action: z.enum(["suspend", "reactivate", "revoke_invitation"]),
  userId: z.string().uuid().optional(),
  invitationId: z.string().uuid().optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const actor = await getActor();
    if ("response" in actor) return actor.response;
    const parsed = changeSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid staff action." }, { status: 400 });
    const { action, userId, invitationId } = parsed.data;

    if (action === "revoke_invitation") {
      if (!invitationId) return NextResponse.json({ error: "Invitation ID required." }, { status: 400 });
      const { data: invite } = await actor.service.from("staff_invitations")
        .select("id,role,status").eq("id", invitationId).maybeSingle();
      if (!invite || invite.status !== "invited") return NextResponse.json({ error: "Only pending invitations can be revoked." }, { status: 404 });
      if (invite.role === "admin" && actor.profile.role !== "super_admin") return NextResponse.json({ error: "Not authorised." }, { status: 403 });
      const { error } = await actor.service.from("staff_invitations")
        .update({ status: "revoked", revoked_at: new Date().toISOString() }).eq("id", invitationId);
      if (error) throw error;
    } else {
      if (!userId) return NextResponse.json({ error: "Staff account ID required." }, { status: 400 });
      const { data: target } = await actor.service.from("profiles").select("role").eq("id", userId).maybeSingle();
      if (!target || target.role === "super_admin" || (target.role === "admin" && actor.profile.role !== "super_admin")) {
        return NextResponse.json({ error: "Not authorised to manage that account." }, { status: 403 });
      }
      if (!["admin", "finance_admin", "compliance_admin", "support"].includes(target.role)) {
        return NextResponse.json({ error: "This is not a staff account." }, { status: 400 });
      }
      const staff_status = action === "suspend" ? "suspended" : "active";
      const { error } = await actor.service.from("profiles")
        .update({ staff_status, updated_at: new Date().toISOString() }).eq("id", userId);
      if (error) throw error;
    }

    await actor.service.from("audit_events").insert({
      actor_id: actor.user.id, action: `staff.${action}`,
      target_type: action === "revoke_invitation" ? "staff_invitation" : "staff_profile",
      target_id: invitationId ?? userId ?? null, details: {},
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "The staff change could not be completed." }, { status: 500 });
  }
}
