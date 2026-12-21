import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminWithdrawalQueue, type WithdrawalQueueItem } from "@/components/admin-withdrawal-queue";
import { AdminWithdrawalFeeSettings } from "@/components/admin-withdrawal-fee-settings";

export default async function AdminPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");

  let admin;
  try { admin = createSupabaseAdminClient(); } catch {
    return <main className="shell" style={{paddingTop:50}}><div className="notice">Administrator database service is not configured.</div></main>;
  }
  const { data: profile } = await admin.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle();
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

  const [{ data, error }, { data: feeSettings, error: feeError }] = await Promise.all([
    admin.rpc("get_withdrawal_queue", { p_limit: 100 }),
    admin.from("withdrawal_fee_settings").select("fee_minor,enabled").eq("currency_code", "KES").maybeSingle()
  ]);
  const withdrawals = (data ?? []) as WithdrawalQueueItem[];
  const initialFee = { enabled: Boolean(feeSettings?.enabled), feeMinor: String(feeSettings?.fee_minor ?? "0") };
  return <main className="shell" style={{paddingTop:42,paddingBottom:70}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}><Link className="btn btn-secondary" href="/admin/deposits">Deposits</Link>{profile.role !== "finance_admin" && <Link className="btn btn-secondary" href="/admin/kyc">KYC review</Link>}<Link className="btn btn-secondary" href="/admin/staff">Team management</Link><span className="pill">ADMIN · AAL2</span></div>
    </header>
    <div className="eyebrow" style={{marginTop:50}}>Financial operations</div>
    <h1 style={{fontSize:42,letterSpacing:-2}}>Withdrawal review.</h1>
    <p className="hero-copy">Approve or reject reserved requests. Approval is not payout confirmation; only verified provider settlement can mark a request paid.</p>
    <AdminWithdrawalFeeSettings initialFee={initialFee} initialError={Boolean(feeError)} />
    {error ? <div className="notice">Withdrawal queue could not be loaded. Check that the latest database migrations have been applied.</div> : <AdminWithdrawalQueue initialItems={withdrawals} />}
  </main>;
}