import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { StaffManager } from "@/components/staff-manager";

export const dynamic = "force-dynamic";

export default async function OwnerControlPage() {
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
  if (!profile || profile.role !== "super_admin" || profile.staff_status !== "active") redirect("/dashboard");

  const { data: events } = await service.from("audit_events")
    .select("id,action,target_type,target_id,created_at,details")
    .order("created_at", { ascending: false }).limit(100);

  return <main className="shell" style={{paddingTop:38,paddingBottom:80}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <span className="pill">PRIVATE CONTROL</span>
    </header>
    <div className="eyebrow" style={{marginTop:50}}>OWNER CONTROL CENTRE</div>
    <h1 style={{fontSize:42,letterSpacing:-2}}>Exchange oversight.</h1>
    <p className="hero-copy">Private access to staff appointments, access status and the protected activity record.</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:24}}>
      <Link className="btn btn-primary" href="/admin">Open operations</Link>
      <Link className="btn btn-secondary" href="/admin/staff">Manage staff</Link>\n      <Link className="btn btn-secondary" href="/admin/deposits">Deposit monitor</Link>\n      <Link className="btn btn-secondary" href="/admin/kyc">KYC review</Link>
    </div>
    <StaffManager ownerMode />
    <section style={{marginTop:44}}>
      <div className="eyebrow">PROTECTED ACTIVITY</div>
      <h2 style={{fontSize:24,marginTop:8}}>Recent administrative actions</h2>
      <div style={{marginTop:18,border:"1px solid #29313a",borderRadius:9,overflow:"hidden"}}>
        {(events ?? []).length === 0 ? <p style={{padding:16,color:"#9aa4af"}}>No recorded actions yet.</p> :
          (events ?? []).map(event => <article key={event.id} style={{padding:"13px 15px",borderBottom:"1px solid #252d36",display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
            <div><strong style={{fontSize:12}}>{event.action}</strong><div style={{fontSize:10,color:"#8e98a3",marginTop:4}}>{event.target_type} · {event.target_id ?? "—"}</div></div>
            <time style={{fontSize:10,color:"#8e98a3"}}>{new Date(event.created_at).toLocaleString()}</time>
          </article>)}
      </div>
    </section>
  </main>;
}
