import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { StaffManager } from "@/components/staff-manager";
import { OwnerActivityFeed } from "@/components/owner-activity-feed";

export const dynamic = "force-dynamic";

function Metric({ label, value, hint, href, icon }: { label: string; value: number | string; hint: string; href: string; icon: string }) {
  return <Link href={href} className="owner-metric">
    <span className="metric-icon">{icon}</span><span className="metric-label">{label}</span>
    <strong>{value}</strong><small>{hint}</small><span className="metric-link">Open workspace →</span>
  </Link>;
}

const workspaces = [
  { title: "Customer accounts", description: "Customer records, account status and access overview.", href: "/admin/customers", icon: "♙", tag: "CUSTOMERS" },
  { title: "KYC & identity review", description: "Review submitted identity checks and compliance decisions.", href: "/admin/kyc", icon: "✓", tag: "COMPLIANCE" },
  { title: "Deposits & reconciliation", description: "Monitor deposit requests and provider confirmations.", href: "/admin/deposits", icon: "↓", tag: "FINANCE" },
  { title: "Withdrawals", description: "Review reserved withdrawal requests and decisions.", href: "/admin", icon: "↑", tag: "FINANCE" },
  { title: "Team & permissions", description: "Appoint staff, assign roles, suspend or restore access.", href: "/admin/staff", icon: "♧", tag: "PEOPLE" },
  { title: "Security & audit", description: "Review protected actions and administrator security.", href: "/admin/security", icon: "⌑", tag: "SECURITY" },
];

export default async function OwnerControlPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");
  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/admin/security");

  let service;
  try { service = createSupabaseAdminClient(); } catch { redirect("/dashboard"); }
  const { data: profile } = await service.from("profiles").select("role,staff_status,display_name").eq("id", user.id).maybeSingle();
  if (!profile || profile.role !== "super_admin" || profile.staff_status !== "active") redirect("/dashboard");

  const [customers, activeStaff, pendingInvites, deposits, withdrawals, audit] = await Promise.all([
    service.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    service.from("profiles").select("id", { count: "exact", head: true }).in("role", ["admin", "finance_admin", "compliance_admin", "support"]).eq("staff_status", "active"),
    service.from("staff_invitations").select("id", { count: "exact", head: true }).eq("status", "invited"),
    service.from("deposit_intents").select("id", { count: "exact", head: true }),
    service.rpc("get_withdrawal_queue", { p_limit: 100 }),
    service.from("audit_events").select("id,action,target_type,target_id,created_at,details").order("created_at", { ascending: false }).limit(100),
  ]);

  const events = audit.data ?? [];
  const withdrawalCount = Array.isArray(withdrawals.data) ? withdrawals.data.length : 0;
  const displayName = profile.display_name?.trim() || "Owner";

  return <main className="owner-shell">
    <header className="owner-topbar">
      <Link className="owner-brand" href="/"><span className="brand-mark">B</span><span>binX<small>PRIVATE CONTROL</small></span></Link>
      <div className="topbar-right"><span className="secure-pill"><i /> SECURE SESSION · AAL2</span><span className="owner-avatar">{displayName.slice(0,1).toUpperCase()}</span></div>
    </header>

    <section className="owner-welcome">
      <div><div className="owner-eyebrow"><span /> EXCHANGE COMMAND CENTRE</div><h1>Good day, {displayName}.</h1><p>Your private overview of BinX. See what needs attention, then jump straight into the right workspace.</p></div>
      <div className="welcome-actions"><Link href="/admin" className="owner-primary">Open operations dashboard <span>→</span></Link><Link href="/admin/staff" className="owner-secondary">＋ Appoint staff</Link></div>
    </section>

    <section className="owner-section">
      <div className="section-heading"><div><span className="section-kicker">AT A GLANCE</span><h2>Exchange overview</h2><p>Live totals from the BinX database. Select any tile to open its workspace.</p></div><span className="updated-pill">● DATA FROM DATABASE</span></div>
      <div className="owner-metrics">
        <Metric label="Customer accounts" value={customers.count ?? "—"} hint="Registered customer profiles" href="/admin/customers" icon="♙" />
        <Metric label="Active staff" value={activeStaff.count ?? "—"} hint="Enabled operational accounts" href="/admin/staff" icon="♧" />
        <Metric label="Pending invitations" value={pendingInvites.count ?? "—"} hint="Awaiting staff acceptance" href="/admin/staff" icon="✉" />
        <Metric label="Deposit records" value={deposits.count ?? "—"} hint="All recorded deposit intents" href="/admin/deposits" icon="↓" />
        <Metric label="Withdrawal queue" value={withdrawals.error ? "—" : withdrawalCount} hint="Requests currently returned for review" href="/admin" icon="↑" />
        <Metric label="Recent audit events" value={events.length} hint="Latest recorded administrative actions" href="#activity" icon="⌁" />
      </div>
      <p className="metric-footnote">A dash means that particular database count could not be read. Financial balances are intentionally not estimated or fabricated.</p>
    </section>

    <section className="owner-section">
      <div className="section-heading"><div><span className="section-kicker">CONTROL AREAS</span><h2>Choose a workspace</h2><p>Each area opens a focused working screen instead of sending you through a list of text links.</p></div></div>
      <div className="owner-workspaces">{workspaces.map(item => <Link href={item.href} className="workspace-card" key={item.title}>
        <div className="workspace-top"><span className="workspace-icon">{item.icon}</span><span className="workspace-tag">{item.tag}</span></div>
        <h3>{item.title}</h3><p>{item.description}</p><span className="workspace-open">Go to workspace <b>↗</b></span>
      </Link>)}</div>
    </section>

    <section className="owner-section staff-section">
      <div className="section-heading"><div><span className="section-kicker">PEOPLE & ACCESS</span><h2>Manage your operations team</h2><p>Create individual Admin, Finance, KYC and Support accounts, then monitor their access status.</p></div><Link href="/admin/staff" className="owner-secondary">Full staff workspace →</Link></div>
      <StaffManager ownerMode />
    </section>

    <section className="owner-section" id="activity">
      <div className="section-heading"><div><span className="section-kicker">OVERSIGHT & TRACEABILITY</span><h2>Administrative activity</h2><p>Search and filter recent recorded actions. Refresh to pull the latest audit events.</p></div><span className="audit-count">{events.length} events loaded</span></div>
      <OwnerActivityFeed events={events} />
    </section>

    <footer className="owner-footer"><span>binX · Private control workspace</span><span>Protected by verified authenticator session</span></footer>

    <style jsx>{`
      .owner-shell{min-height:100vh;padding:0 max(22px,calc((100vw - 1220px)/2)) 55px;background:radial-gradient(ellipse at 82% 0%,#33291455,transparent 34%),#090d11;color:#edf1f4}
      .owner-topbar{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #28313a}
      .owner-brand{display:flex;align-items:center;gap:10px;font-size:21px;font-weight:900;letter-spacing:-1px}.owner-brand>span:last-child{display:grid;gap:2px}.owner-brand small{font-size:8px;letter-spacing:1.5px;color:#c5a64b}
      .brand-mark{width:35px;height:35px;display:grid;place-items:center;background:#f0b90b;color:#17191d;border-radius:9px;font-size:21px;font-weight:950}
      .topbar-right{display:flex;align-items:center;gap:13px}.secure-pill,.updated-pill{display:inline-flex;align-items:center;gap:7px;border:1px solid #34404a;border-radius:99px;padding:8px 11px;color:#aab5be;font-size:9px;letter-spacing:.7px}
      .secure-pill i,.owner-eyebrow span{width:7px;height:7px;border-radius:50%;background:#0ecb81;box-shadow:0 0 10px #0ecb8170}.owner-avatar{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#3a301b;border:1px solid #725c2a;color:#f6d36c;font-weight:850}
      .owner-welcome{display:flex;align-items:center;justify-content:space-between;gap:25px;padding:43px 0 38px;border-bottom:1px solid #28313a}
      .owner-eyebrow,.section-kicker{display:flex;align-items:center;gap:8px;color:#e8bd4e;font-size:9px;font-weight:850;letter-spacing:1.5px}
      .owner-welcome h1{font-size:clamp(30px,4vw,43px);letter-spacing:-1.8px;margin:14px 0 8px}.owner-welcome p,.section-heading p{margin:0;color:#97a3ad;font-size:12px;line-height:1.7;max-width:640px}
      .welcome-actions{display:flex;gap:9px;flex-wrap:wrap}.owner-primary,.owner-secondary{min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:12px;padding:0 15px;border-radius:8px;font-size:11px;font-weight:800;white-space:nowrap}
      .owner-primary{background:#f0b90b;color:#17191d}.owner-primary:hover{filter:brightness(1.1)}.owner-secondary{border:1px solid #414c56;background:#161e25;color:#e1e7eb}.owner-secondary:hover{border-color:#b58c2f;color:#f4ce63}
      .owner-section{padding:31px 0;border-bottom:1px solid #28313a}.section-heading{display:flex;align-items:end;justify-content:space-between;gap:18px;margin-bottom:18px}
      .section-heading h2{font-size:22px;letter-spacing:-.7px;margin:7px 0 5px}.updated-pill{font-size:8px;color:#81d5ac;border-color:#24543d;background:#10251c}
      .owner-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .owner-metric{min-height:155px;position:relative;display:grid;align-content:start;gap:8px;padding:17px;border:1px solid #303b45;border-radius:12px;background:linear-gradient(145deg,#182129,#11181e);transition:transform .16s,border-color .16s}
      .owner-metric:hover,.workspace-card:hover{transform:translateY(-2px);border-color:#9c792c;box-shadow:0 12px 26px #0004}
      .metric-icon,.workspace-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:#342b18;border:1px solid #695323;color:#f5cc58;font-size:17px}
      .metric-label{font-size:11px;color:#aab5be}.owner-metric strong{font-size:28px;line-height:1.1;letter-spacing:-.8px;font-variant-numeric:tabular-nums}.owner-metric small{font-size:10px;color:#7f8c97}.metric-link{position:absolute;right:14px;bottom:17px;color:#e9bd4c;font-size:9px;font-weight:800}
      .metric-footnote{font-size:9px;color:#75828d;margin:11px 2px 0}
      .owner-workspaces{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.workspace-card{min-height:170px;padding:17px;border:1px solid #303b45;border-radius:12px;background:linear-gradient(145deg,#182129,#11181e);display:flex;flex-direction:column;align-items:flex-start;transition:transform .16s,border-color .16s}
      .workspace-top{width:100%;display:flex;align-items:center;justify-content:space-between}.workspace-tag{font-size:8px;letter-spacing:1px;color:#8996a1}.workspace-card h3{font-size:14px;margin:15px 0 6px}.workspace-card p{font-size:10px;line-height:1.6;color:#8d99a3;margin:0;flex:1}.workspace-open{display:flex;gap:8px;align-items:center;margin-top:16px;color:#e9bd4c;font-size:10px;font-weight:800}
      .staff-section :global(.staff-workspace){margin-top:0}.staff-section :global(.staff-intro){display:none}
      .audit-count{font-size:10px;color:#aab5be;white-space:nowrap}
      .owner-footer{display:flex;justify-content:space-between;gap:15px;padding:24px 0;color:#66737e;font-size:9px}
      @media(max-width:850px){.owner-welcome{align-items:flex-start;flex-direction:column}.owner-metrics,.owner-workspaces{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:520px){.owner-shell{padding-left:14px;padding-right:14px}.owner-topbar{height:65px}.secure-pill{font-size:7px;padding:7px}.owner-welcome{padding:30px 0}.welcome-actions{width:100%}.welcome-actions a{flex:1}.owner-metrics,.owner-workspaces{grid-template-columns:1fr}.owner-metric{min-height:138px}.workspace-card{min-height:150px}.section-heading{align-items:flex-start;flex-direction:column}.owner-footer{flex-direction:column}}
    `}</style>
  </main>;
}
