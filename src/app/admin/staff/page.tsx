import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { StaffManager } from "@/components/staff-manager";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/admin/security");

  let service;
  try { service = createSupabaseAdminClient(); } catch { redirect("/dashboard"); }
  const { data: profile } = await service.from("profiles")
    .select("role,staff_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.staff_status !== "active" || !["admin", "super_admin"].includes(profile.role)) redirect("/dashboard");

  return <main className="shell" style={{paddingTop:38,paddingBottom:76}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link className="brand" href="/admin"><span className="brand-mark">B</span>binX</Link>
      <Link className="btn btn-secondary" href="/admin">Back to operations</Link>
    </header>
    <div className="eyebrow" style={{marginTop:48}}>PEOPLE & PERMISSIONS</div>
    <h1 style={{fontSize:40,letterSpacing:-2,marginTop:10}}>Team management.</h1>
    <p className="hero-copy">Invite trusted colleagues and assign their operational responsibilities.</p>
    <StaffManager ownerMode={profile.role === "super_admin"} />
  </main>;
}
