import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { StaffManager } from "@/components/staff-manager";
import { OwnerActivityFeed } from "@/components/owner-activity-feed";
import "./owner-dashboard.css";

export const dynamic = "force-dynamic";

function Metric({ label, value, hint, href, icon }: { label: string; value: number | string; hint: string; href: string; icon: string }) {
  return <Link href={href} className="owner-metric">
    <span className="metric-icon">{icon}</span><span className="metric-label">{label}</span>
    <strong>{value}</strong><small>{hint}</small><span className="metric-link">Open workspace →</span>
  </Link>;
}

const workspaces = [
  { title: "Operations overview", description: "Open the operational queue and review outstanding financial actions.", href: "/admin", icon: "⌂", tag: "OPERATIONS" },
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


  </main>;
}
