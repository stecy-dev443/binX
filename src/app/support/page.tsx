import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    return <main className="shell" style={{paddingTop:48,paddingBottom:70}}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div className="eyebrow" style={{marginTop:48}}>SUPPORT SECURITY</div>
      <h1 style={{fontSize:38}}>Verify your support account.</h1>
      <p className="hero-copy">Support access requires an authenticator-verified session.</p>
      <Link className="btn btn-primary" href="/admin/security">Set up or verify authenticator</Link>
    </main>;
  }
  const service = createSupabaseAdminClient();
  const { data: profile } = await service.from("profiles").select("role,staff_status,display_name").eq("id", user.id).maybeSingle();
  if (!profile || profile.role !== "support" || profile.staff_status !== "active") redirect("/dashboard");

  const [{ data: deposits }, { data: withdrawals }, { count: pendingDeposits }, { count: pendingWithdrawals }] = await Promise.all([
    service.from("deposit_intents").select("id,owner_id,requested_currency,status,created_at").order("created_at", { ascending: false }).limit(15),
    service.from("withdrawal_requests").select("id,owner_id,currency_code,status,created_at").order("created_at", { ascending: false }).limit(15),
    service.from("deposit_intents").select("id", { count: "exact", head: true }).in("status", ["initiating","submitted","confirmed"]),
    service.from("withdrawal_requests").select("id", { count: "exact", head: true }).in("status", ["reserved","approved","processing"])
  ]);
  const ownerIds = Array.from(new Set([...(deposits ?? []).map(row => row.owner_id), ...(withdrawals ?? []).map(row => row.owner_id)]));
  const { data: customers } = ownerIds.length
    ? await service.from("profiles").select("id,display_name").in("id", ownerIds)
    : { data: [] as {id:string;display_name:string|null}[] };
  const names = new Map((customers ?? []).map(row => [row.id, row.display_name || "Customer"]));
  const activities = [
    ...(deposits ?? []).map(row => ({ id: row.id, owner: names.get(row.owner_id) || "Customer", kind: "Deposit", currency: row.requested_currency, status: row.status, created: row.created_at })),
    ...(withdrawals ?? []).map(row => ({ id: row.id, owner: names.get(row.owner_id) || "Customer", kind: "Withdrawal", currency: row.currency_code, status: row.status, created: row.created_at }))
  ].sort((a,b) => new Date(b.created).getTime() - new Date(a.created).getTime()).slice(0,20);

  return <main className="shell" style={{paddingTop:38,paddingBottom:76}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:14,flexWrap:"wrap"}}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div style={{display:"flex",gap:9,alignItems:"center"}}><span className="pill">SUPPORT DESK · AAL2</span><Link className="btn btn-secondary" href="/dashboard">Customer view</Link></div>
    </header>
    <div className="eyebrow" style={{marginTop:46}}>CUSTOMER EXPERIENCE</div>
    <h1 style={{fontSize:42,letterSpacing:-2,marginTop:8}}>Support desk.</h1>
    <p className="hero-copy">Welcome{profile.display_name ? ", " + profile.display_name : ""}. Review payment and withdrawal statuses, help customers understand next steps, and escalate financial decisions to the authorised Admin team.</p>
    <section className="support-grid">
      <article className="support-stat"><span>Pending deposits</span><strong>{pendingDeposits ?? 0}</strong><small>Awaiting provider confirmation</small></article>
      <article className="support-stat"><span>Withdrawal reviews</span><strong>{pendingWithdrawals ?? 0}</strong><small>Awaiting authorised staff action</small></article>
      <article className="support-stat"><span>Recent activity</span><strong>{activities.length}</strong><small>Latest payment and payout events</small></article>
    </section>
    <section className="support-panel">
      <div className="eyebrow">CUSTOMER ACTIVITY</div><h2>Recent payment activity</h2>
      {activities.length === 0 ? <p>No payment activity has been recorded yet.</p> : <div className="support-list">{activities.map(item => <article key={item.id} className="support-row">
        <div><strong>{item.owner}</strong><small>{item.kind} · {item.currency} · {new Date(item.created).toLocaleString()}</small><small className="ref">{item.id}</small></div>
        <span className={"status " + item.status}>{item.status.replaceAll("_"," ")}</span>
      </article>)}</div>}
    </section>
    <section className="support-contact">
      <div><div className="eyebrow">CUSTOMER COMMUNICATION</div><h2>Support mailbox</h2><p>Use the official BinX support mailbox for customer follow-up. Support staff cannot approve withdrawals, manually credit deposits, change balances or access restricted identity documents.</p></div>
      <a className="btn btn-primary" href="mailto:customersupportbinx@gmail.com">Open support email</a>
      <strong>customersupportbinx@gmail.com</strong>
    </section>
    <style>{`
      .support-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:26px 0}
      .support-stat,.support-panel,.support-contact{padding:20px;border:1px solid #303944;border-radius:13px;background:#14191f}
      .support-stat{display:grid;gap:7px}.support-stat span{font-size:11px;color:#9aa4af}.support-stat strong{font-size:29px;color:#f0b90b}.support-stat small{font-size:10px;color:#8d98a2}
      .support-panel h2,.support-contact h2{font-size:20px;margin:8px 0}.support-panel>p,.support-contact p{font-size:11px;color:#9aa4af;line-height:1.6}
      .support-list{display:grid;margin-top:15px}.support-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid #ffffff12}.support-row>div{display:grid;gap:4px;min-width:0}.support-row strong{font-size:12px}.support-row small{font-size:10px;color:#9aa4af}.support-row .ref{overflow-wrap:anywhere;font-size:9px;color:#69737d}
      .status{font-size:9px;text-transform:uppercase;white-space:nowrap;padding:6px 8px;border-radius:20px;background:#2b3037;color:#c5cbd2}.status.submitted,.status.initiating,.status.reserved{background:#342d1c;color:#edcf78}.status.reconciled,.status.paid,.status.approved{background:#163326;color:#7ed8a5}.status.failed,.status.rejected{background:#3a2024;color:#f1a0a7}
      .support-contact{display:grid;gap:10px;margin-top:15px}.support-contact .btn{justify-self:start}.support-contact>strong{font-size:12px;color:#f0b90b}
      @media(max-width:650px){.support-grid{grid-template-columns:1fr}.support-row{align-items:flex-start;flex-direction:column}.support-row .status{align-self:flex-start}}
    `}</style>
  </main>;
}
