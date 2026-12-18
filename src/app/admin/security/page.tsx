import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminMfaSetup } from "@/components/admin-mfa-setup";

export default async function AdminSecurityPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");
  let profile;
  try {
    const admin = createSupabaseAdminClient();
    const result = await admin.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
    profile = result.data;
  } catch {
    redirect("/dashboard");
  }
  if (!profile || profile.staff_status !== "active" || !["admin", "finance_admin", "super_admin", "support"].includes(profile.role)) redirect("/dashboard");

  return <main className="shell" style={{paddingTop:42,paddingBottom:70}}>
    <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
    <div className="eyebrow" style={{marginTop:50}}>Security controls</div>
    <h1 style={{fontSize:42,letterSpacing:-2}}>Protect administrator access.</h1>
    <p className="hero-copy">Set up a time-based one-time password authenticator. Do not share the setup key or verification codes.</p>
    <AdminMfaSetup />
  </main>;
}
