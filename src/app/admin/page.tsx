import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminWithdrawalQueue, type WithdrawalQueueItem } from "@/components/admin-withdrawal-queue";
import { AdminWithdrawalFeeSettings } from "@/components/admin-withdrawal-fee-settings";
import { getDarajaReadiness } from "@/lib/payments/daraja";

export const dynamic = "force-dynamic";

const tools = [
  { href: "/admin/deposits", title: "Deposit operations", detail: "Monitor STK requests, callbacks and provider reconciliation.", icon: "↓" },
  { href: "/admin", title: "Withdrawal review", detail: "Review reserved requests and record approve or reject decisions.", icon: "↑" },
  { href: "/admin/kyc", title: "Identity & KYC", detail: "Review identity submissions and compliance decisions.", icon: "◇" },
  { href: "/admin/staff", title: "Team & permissions", detail: "Manage staff invitations, access and role assignments.", icon: "◎" },
];

export default async function AdminPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");

  let admin;
  try { admin = createSupabaseAdminClient(); } catch {
    return <main className="shell" style={{paddingTop:50}}><div className="notice">Administrator database service is not configured.</div></main>;
  }
  const { data: profile } = await admin.from("profiles").select("role,staff_status,display_name").eq("id", user.id).maybeSingle();
  if (!profile || profile.staff_status !== "active" || !["admin", "finance_admin", "super_admin"].includes(profile.role)) redirect("/dashboard");

  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    return <main className="shell" style={{paddingTop:50,paddingBottom:70}}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div className="eyebrow" style={{marginTop:50}}>Administrator security</div>
      <h1 style={{fontSize:38}}>MFA verification required.</h1>
      <p className="hero-copy">Privileged financial actions require a verified authenticator factor and AAL2 session.</p>
      <Link className="btn btn-primary" href="/admin/security">Set up or verify authenticator</Link>
    </main>;
  }

  const [{ data: queue, error }, { count: pendingDeposits }, { count: pendingKyc }, { count: customers }] = await Promise.all([
    admin.rpc("get_withdrawal_queue", { p_limit: 100 }),
    admin.from("deposit_intents").select("id", { count: "exact", head: true }).in("status", ["initiating","submitted","confirmed"]),
    admin.from("kyc_cases").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer")
  ]);
  const withdrawals = (queue ?? []) as WithdrawalQueueItem[];
  const darajaReadiness = getDarajaReadiness();
  const darajaReady = darajaReadiness === "configured-not-probed";

  return <main className="shell" style={{paddingTop:38,paddingBottom:76}}>
    <header className="admin-header">
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div className="admin-header-right"><span className="pill">ADMIN · AAL2</span><Link className="btn btn-secondary" href="/dashboard">Customer view</Link></div>
    </header>
    <div className="eyebrow" style={{marginTop:45}}>BINX OPERATIONS CONSOLE</div>
    <h1 className="admin-title">Good to see you{profile.display_name ? ", " + profile.display_name : ""}.</h1>
    <p className="hero-copy">Your operations workspace for payments, withdrawals, customer verification and team coordination.</p>

    <section className="admin-stats">
      <article><span>Deposits awaiting confirmation</span><strong>{pendingDeposits ?? 0}</strong><small>Provider status not yet reconciled</small></article>
      <article><span>Withdrawal queue</span><strong>{withdrawals.length}</strong><small>Requests requiring staff review</small></article>
      {profile.role !== "finance_admin" && <article><span>Pending identity checks</span><strong>{pendingKyc ?? 0}</strong><small>Awaiting compliance review</small></article>}
      <article><span>Customer accounts</span><strong>{customers ?? 0}</strong><small>Registered customer profiles</small></article>
    </section>

    <section className="admin-tools">
      <div className="section-head"><div><div className="eyebrow">YOUR WORKSPACE</div><h2>Operations modules</h2></div></div>
      <div className="tool-grid">
        {tools.filter(tool => (tool.href !== "/admin/kyc" || profile.role !== "finance_admin") && (tool.href !== "/admin/staff" || profile.role !== "finance_admin")).map(tool => <Link href={tool.href} className="tool-card" key={tool.title}>
          <span className="tool-icon">{tool.icon}</span><span><strong>{tool.title}</strong><small>{tool.detail}</small></span><b>→</b>
        </Link>)}
      </div>
    </section>

    <section className="readiness">
      <div><div className="eyebrow">PAYMENT RAIL READINESS</div><h2>Safaricom Daraja · M-Pesa</h2><p>{darajaReady ? "Server-side credentials are present. This is configuration readiness only; a real provider handshake is still required." : "Deposit requests cannot start until the Daraja sandbox credentials and public callback URL are configured for this deployment."}</p></div>
      <span className={darajaReady ? "ready" : "needs-setup"}>{darajaReady ? "Configured · unprobed" : "Setup required"}</span>
    </section>

    <AdminWithdrawalFeeSettings />

    <section style={{marginTop:30}}>
      <div className="eyebrow">FINANCIAL OPERATIONS</div>
      <h2 style={{fontSize:25,letterSpacing:-.7,marginTop:8}}>Withdrawal review queue</h2>
      <p className="hero-copy">Approval does not send money. Payout completion remains a separate step requiring verified provider settlement.</p>
      {error ? <div className="notice">Withdrawal queue could not be loaded. Check that the latest database migrations have been applied.</div> : <AdminWithdrawalQueue initialItems={withdrawals} />}
    </section>
    <style>{`
      .admin-header,.admin-header-right,.section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .admin-title{font-size:clamp(32px,5vw,46px);letter-spacing:-2px;margin:10px 0}
      .admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:28px 0}
      .admin-stats article{display:grid;gap:7px;padding:17px;border:1px solid #303944;border-radius:12px;background:#14191f}
      .admin-stats span{font-size:10px;color:#9aa4af;line-height:1.5}.admin-stats strong{font-size:30px;color:#f0b90b}.admin-stats small{font-size:9px;color:#7e8994}
      .admin-tools{margin:32px 0}.section-head h2{font-size:24px;margin:7px 0}.tool-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:15px}
      .tool-card{display:flex;align-items:center;gap:13px;padding:17px;border:1px solid #303944;border-radius:12px;background:#14191f;color:#eaecef;text-decoration:none;min-width:0}
      .tool-card:hover{border-color:#a98415;background:#191d22}.tool-icon{width:39px;height:39px;display:grid;place-items:center;flex:none;border-radius:10px;background:#302916;color:#f0b90b;font-size:20px}
      .tool-card>span:nth-child(2){display:grid;gap:5px;min-width:0;flex:1}.tool-card strong{font-size:12px}.tool-card small{font-size:10px;color:#9aa4af;line-height:1.5}.tool-card>b{color:#f0b90b}
      .readiness{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px;border:1px solid #55472a;border-radius:12px;background:#211d14;margin:24px 0}
      .readiness h2{font-size:17px;margin:6px 0}.readiness p{font-size:10px;color:#b3a98d;line-height:1.6;margin:0;max-width:600px}
      .ready,.needs-setup{white-space:nowrap;font-size:9px;font-weight:800;border-radius:20px;padding:7px 10px;background:#1a382a;color:#8fe0ad}.needs-setup{background:#49331c;color:#f1c36b}
      @media(max-width:760px){.admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.tool-grid{grid-template-columns:1fr}}
      @media(max-width:420px){.admin-stats article{padding:13px}.readiness{align-items:flex-start;flex-direction:column}}
    `}</style>
  </main>;
}