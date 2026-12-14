"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ExchangeNav } from "@/components/exchange-nav";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/auth/callback" }
        });
        if (error) throw error;
        setMessage(data.session ? "Account created. Opening your dashboard…" : "Check your email to confirm your account, then sign in.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <><ExchangeNav/><main className="shell bx-account-shell" style={{minHeight:"calc(100vh - 62px)",display:"grid",placeItems:"center",paddingTop:40,paddingBottom:40}}>
      <section className="market-card" style={{width:"min(440px,100%)"}}>
        <Link className="brand" href="/"><span className="brand-mark">B</span>binX</Link>
        <div className="eyebrow" style={{marginTop:34}}>Your account</div>
        <h1 style={{fontSize:34,letterSpacing:-1.5,margin:"10px 0 8px"}}>{mode === "signin" ? "Welcome back." : "Create your account."}</h1>
        <p className="hero-copy" style={{fontSize:13}}>Secure account access. Wallet and trading actions remain unavailable in this development preview.</p>
        <div style={{display:"flex",gap:8,margin:"24px 0"}}>
          <button className={mode === "signin" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setMode("signin")} type="button">Sign in</button>
          <button className={mode === "signup" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setMode("signup")} type="button">Create account</button>
        </div>
        <form onSubmit={submit} style={{display:"grid",gap:14}}>
          <label style={{display:"grid",gap:7,fontSize:12,color:"#c5c9cb"}}>Email address
            <input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} style={fieldStyle}/>
          </label>
          <label style={{display:"grid",gap:7,fontSize:12,color:"#c5c9cb"}}>Password
            <input required minLength={8} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} style={fieldStyle}/>
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy} style={{marginTop:5,opacity:busy?0.65:1}}>{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"}</button>
        </form>
        {message && <p role="status" style={{fontSize:12,lineHeight:1.6,color:"#f0c84b",marginTop:16}}>{message}</p>}
        <p className="muted" style={{fontSize:11,lineHeight:1.6,marginTop:22}}>By continuing, you acknowledge that BinX is a development preview and is not accepting deposits or trades.</p>
      </section>
    </main></>
  );
}

const fieldStyle = {background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:"13px 12px",color:"#f4f5f2",outline:"none",width:"100%",fontSize:14};