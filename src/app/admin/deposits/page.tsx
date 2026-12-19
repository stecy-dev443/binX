import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatMinorUnits } from "@/lib/finance/money";

export const dynamic = "force-dynamic";

export default async function DepositOperationsPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/admin/security");
  let service;
  try { service = createSupabaseAdminClient(); } catch { redirect("/dashboard"); }
  const { data: profile } = await service.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.staff_status !== "active" || !["admin","finance_admin","super_admin"].includes(profile.role)) redirect("/dashboard");

  const [{ data: deposits }, { data: currencies }] = await Promise.all([
    service.from("deposit_intents").select("id,owner_id,requested_amount_minor,requested_currency,status,provider_reference,created_at,callback_received_at,provider_result_code").order("created_at", { ascending: false }).limit(100),
    service.from("currencies").select("code,minor_unit"),
  ]);
  const ownerIds = Array.from(new Set((deposits ?? []).map(row => row.owner_id)));
  const { data: profiles } = ownerIds.length
    ? await service.from("profiles").select("id,display_name").in("id", ownerIds)
    : { data: [] as {id:string;display_name:string|null}[] };
  const names = new Map((profiles ?? []).map(row => [row.id, row.display_name]));
  const units = new Map((currencies ?? []).map(row => [row.code, row.minor_unit]));

  return <main className="shell" style={{paddingTop:38,paddingBottom:76}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link className="brand" href="/admin"><span className="brand-mark">B</span>binX</Link>
      <Link className="btn btn-secondary" href="/admin">Back to operations</Link>
    </header>
    <div className="eyebrow" style={{marginTop:48}}>PAYMENT OPERATIONS</div>
    <h1 style={{fontSize:40,letterSpacing:-2,marginTop:10}}>Deposit activity.</h1>
    <p className="hero-copy">Provider-confirmed deposits are reconciled automatically. This register is for monitoring and investigation; staff cannot credit a deposit from a screenshot or unverified claim.</p>
    <div style={{marginTop:28,display:"grid",gap:10}}>
      {(deposits ?? []).length === 0 ? <div className="feature"><h3>No deposits recorded</h3><p>Deposit activity will appear here after customers initiate payments.</p></div> :
        (deposits ?? []).map(item => <article className="feature" key={item.id} style={{display:"flex",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
          <div><span className="eyebrow">{item.requested_currency} · {item.status.toUpperCase()}</span><h3 style={{marginTop:7}}>{names.get(item.owner_id) || "Customer"}</h3><p style={{fontSize:10}}>{item.id}</p><p style={{fontSize:10}}>Created {new Date(item.created_at).toLocaleString()}</p></div>
          <div style={{textAlign:"right"}}><strong style={{fontSize:21}}>{item.requested_currency} {formatMinorUnits(BigInt(item.requested_amount_minor), units.get(item.requested_currency) ?? 2)}</strong><p style={{fontSize:10}}>Provider reference: {item.provider_reference || "Awaiting confirmation"}</p><p style={{fontSize:10}}>Callback: {item.callback_received_at ? new Date(item.callback_received_at).toLocaleString() : "Not received"}</p></div>
        </article>)
      }
    </div>
  </main>;
}
