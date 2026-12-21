import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(date);
}

export default async function AdminCustomersPage() {
  let session;
  try { session = await createSupabaseServerClient(); } catch { redirect("/auth?error=configuration"); }
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/auth");

  const { data: assurance } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/admin/security");

  let service;
  try { service = createSupabaseAdminClient(); } catch {
    return <main className="shell" style={{ paddingTop: 48 }}><div className="notice">Customer directory is not configured.</div></main>;
  }

  const { data: profile, error: profileError } = await service.from("profiles")
    .select("role,staff_status").eq("id", user.id).maybeSingle();
  if (profileError || !profile || profile.role !== "super_admin" || profile.staff_status !== "active") redirect("/dashboard");

  const [{ data: customers, error }, { count }] = await Promise.all([
    service.from("profiles").select("id,display_name,created_at")
      .eq("role", "customer").order("created_at", { ascending: false }).limit(100),
    service.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer")
  ]);

  return <main className="shell" style={{ paddingTop: 42, paddingBottom: 72 }}>
    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
      <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link className="btn btn-secondary" href="/owner">Owner overview</Link>
        <Link className="btn btn-secondary" href="/admin">Operations</Link>
      </div>
    </header>

    <div className="eyebrow" style={{ marginTop: 48 }}>CUSTOMER ACCOUNTS · OWNER ACCESS</div>
    <h1 style={{ fontSize: 40, letterSpacing: -1.8, margin: "10px 0" }}>Customer directory.</h1>
    <p className="hero-copy">A read-only view of registered customer profiles. Sensitive identity documents and payment credentials are not shown here.</p>

    {error ? <div className="notice" role="alert">Customer records could not be loaded. Check the administrator database connection.</div> : <>
      <div className="market-card" style={{ marginTop: 24, padding: 18 }}>
        <span className="eyebrow">REGISTERED CUSTOMERS</span>
        <div style={{ fontSize: 32, fontWeight: 800, marginTop: 8 }}>{count ?? "—"}</div>
        <small style={{ color: "var(--muted)" }}>Showing the latest {customers?.length ?? 0} profiles, with a maximum of 100 per page.</small>
      </div>

      <section className="market-card" style={{ marginTop: 16, overflowX: "auto" }} aria-label="Customer accounts">
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 440, textAlign: "left" }}>
          <thead><tr>
            <th style={cellHead}>Customer</th><th style={cellHead}>Account reference</th><th style={cellHead}>Registered</th>
          </tr></thead>
          <tbody>
            {(customers ?? []).map(customer => <tr key={customer.id}>
              <td style={cell}><strong>{customer.display_name?.trim() || "Customer"}</strong></td>
              <td style={cell}><code>{customer.id.slice(0, 8).toUpperCase()}</code></td>
              <td style={cell}>{dateLabel(customer.created_at)}</td>
            </tr>)}
            {(!customers || customers.length === 0) && <tr><td style={cell} colSpan={3}>No customer profiles are available.</td></tr>}
          </tbody>
        </table>
      </section>
    </>}
    <p style={{ color: "var(--muted)", fontSize: 11, lineHeight: 1.6, marginTop: 16 }}>This directory is read-only. Account suspension, identity review and financial actions remain in their dedicated, permission-controlled workspaces.</p>
  </main>;
}

const cellHead = { padding: "13px 12px", borderBottom: "1px solid var(--line)", color: "var(--muted)", fontSize: 10, letterSpacing: 1, textTransform: "uppercase" as const };
const cell = { padding: "14px 12px", borderBottom: "1px solid var(--line)", fontSize: 12, color: "var(--text)" };
