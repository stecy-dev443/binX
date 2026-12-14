import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth?error=configuration");
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  return (
    <main className="shell" style={{paddingTop:42,paddingBottom:70}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16}}>
        <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
        <span className="pill">DEVELOPMENT PREVIEW</span>
      </header>
      <section style={{marginTop:56}}>
        <div className="eyebrow">Customer workspace</div>
        <h1 style={{fontSize:42,letterSpacing:-2}}>Welcome to BinX.</h1>
        <p className="hero-copy">Signed in as {user.email}. Your account session is active.</p>
      </section>
      <div className="notice" style={{marginTop:28}}>Wallet balances, deposits, conversions, withdrawals and trading are intentionally unavailable until the financial backend and required approvals have been completed. No sample balances are displayed.</div>
      <div className="feature-grid" style={{marginTop:22}}>
        {[["Wallet","Currency accounts are not yet activated."],["Activity","No transactions are displayed or fabricated."],["Security","Keep your account credentials private."]].map(([title,copy])=><article className="feature" key={title}><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
    </main>
  );
}