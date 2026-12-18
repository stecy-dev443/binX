"use client";

import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";

function subscribeLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}
function getLocationSearch() { return window.location.search; }
function getServerLocationSearch() { return ""; }

export default function AuthPage() {
  const router = useRouter();
  const locationSearch = useSyncExternalStore(subscribeLocation, getLocationSearch, getServerLocationSearch);
  const urlMode = new URLSearchParams(locationSearch).get("mode") === "signin" ? "signin" : "signup";
  const [modeOverride, setModeOverride] = useState<"signin" | "signup" | null>(null);
  const mode = modeOverride ?? urlMode;
  const setMode = (next: "signin" | "signup") => setModeOverride(next);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.auth.getUser().then(({ data }) => {
        if (active && data.user) router.replace("/dashboard");
      });
    } catch {
      // The form will show the normal configuration error when submitted.
    }
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = user
          ? await supabase.from("profiles").select("role,staff_status").eq("id", user.id).maybeSingle()
          : { data: null };
        const destination = profile?.staff_status === "active"
          ? profile.role === "super_admin" ? "/owner"
            : profile.role === "compliance_admin" ? "/admin/kyc"
            : ["admin", "finance_admin"].includes(profile.role) ? "/admin"
            : "/dashboard"
          : "/dashboard";
        router.replace(destination);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/auth/callback", data: { display_name: displayName.trim() } }
        });
        if (error) throw error;
        if (data.session) { router.replace("/dashboard"); router.refresh(); } else { setMessage("Check your email to verify your account. Once verified, you can sign in and stay signed in across BinX."); }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const registering = mode === "signup";

  return (
    <main className="exchange-page binx-auth-page">
      <ExchangeNav />
      <div className="exchange-container auth-container">
        <div className="page-breadcrumb"><Link href="/">BinX</Link><span>/</span> {registering ? "Register" : "Log in"}</div>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-brand-mark">B</div>
          <h1 id="auth-title">{registering ? "Create your BinX account" : "Welcome back"}</h1>
          <p className="auth-subtitle">{registering ? "Register with your email address to get started." : "Log in to your BinX account."}</p>

          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "signup"} className={registering ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Register</button>
            <button type="button" role="tab" aria-selected={mode === "signin"} className={!registering ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); }}>Log in</button>
          </div>

          <form onSubmit={submit} className="auth-form">
            {registering && <><label htmlFor="binx-display-name">Your display name</label><input id="binx-display-name" required minLength={2} maxLength={40} autoComplete="nickname" placeholder="How should BinX show your name?" value={displayName} onChange={event => setDisplayName(event.target.value)} /><small className="auth-name-note">Choose the name customers and support will see. Your email remains private.</small></>}
            <label htmlFor="binx-email">Email address</label>
            <input id="binx-email" required type="email" autoComplete="email" placeholder="Enter email address" value={email} onChange={event => setEmail(event.target.value)} />

            <label htmlFor="binx-password">Password</label>
            <div className="auth-password-wrap">
              <input id="binx-password" required minLength={8} type={showPassword ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} placeholder={registering ? "Create a password (8 characters minimum)" : "Enter password"} value={password} onChange={event => setPassword(event.target.value)} />
              <button className="auth-show" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>

            <button className="primary-action auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" : registering ? "Create account" : "Log in"} <ArrowUpRight size={15} />
            </button>
          </form>

          {message && <p className="auth-message" role="status">{message}</p>}
          <p className="auth-switch">{registering ? "Already have an account?" : "New to BinX?"} <button type="button" onClick={() => { setMode(registering ? "signin" : "signup"); setMessage(""); }}>{registering ? "Log in" : "Create an account"}</button></p>
          <p className="auth-legal">By creating an account, you agree to use BinX responsibly. This preview does not execute trades or accept deposits.</p>
        </section>
      </div>
      <ExchangeFooter />

      <style jsx>{`
        .binx-auth-page{background:#0b0e11;color:#eaecef;min-height:100vh}
        .auth-container{padding-bottom:54px}
        .page-breadcrumb a{color:#c4c9d0}.page-breadcrumb a:hover{color:#f0b90b}
        .auth-card{width:min(100%,430px);margin:44px auto 28px;padding:32px;background:#151a20;border:1px solid #2b323b;border-radius:10px;box-shadow:0 18px 55px #0004}
        .auth-brand-mark{width:38px;height:38px;display:grid;place-items:center;background:#f0b90b;color:#17191d;border-radius:8px;font-size:24px;font-weight:900;margin-bottom:23px}
        .auth-card h1{font-size:25px;letter-spacing:-.7px;line-height:1.25;margin:0 0 8px}
        .auth-subtitle{font-size:12px;color:#929ba5;line-height:1.6;margin:0}
        .auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:#0b0e11;border:1px solid #303741;border-radius:7px;margin:25px 0}
        .auth-tabs button{height:38px;border:0;border-radius:5px;background:transparent;color:#929ba5;font-size:12px;font-weight:700;cursor:pointer}
        .auth-tabs button.active{background:#f0b90b;color:#17191d}
        .auth-form{display:grid;gap:10px}
        .auth-form label{font-size:11px;color:#c4c9d0;font-weight:650;margin-top:3px}
        .auth-name-note{font-size:10px;line-height:1.5;color:#8f9aa5;margin:-5px 0 4px}
        .auth-form>input,.auth-password-wrap{height:46px;width:100%;box-sizing:border-box;padding:0 13px;background:#0b0e11;border:1px solid #303741;border-radius:6px;color:#eaecef;font-size:12px;outline:0}
        .auth-form>input:focus,.auth-password-wrap:focus-within{border-color:#f0b90b;box-shadow:0 0 0 2px #f0b90b16}
        .auth-form input::placeholder{color:#65707b}
        .auth-password-wrap{display:flex;align-items:center;gap:8px}
        .auth-password-wrap input{min-width:0;flex:1;height:100%;border:0;outline:0;background:transparent;color:#eaecef;font-size:12px}
        .auth-show{display:grid;place-items:center;border:0;background:transparent;color:#929ba5;cursor:pointer;padding:5px}
        .auth-submit{width:100%;height:44px;margin-top:12px;border:0;cursor:pointer}
        .auth-submit:disabled{opacity:.6;cursor:wait}
        .auth-message{font-size:11px;line-height:1.6;color:#f0c84b;background:#f0b90b12;border:1px solid #f0b90b35;padding:11px;border-radius:6px;margin:14px 0 0}
        .auth-switch{text-align:center;font-size:11px;color:#929ba5;margin:22px 0 0}
        .auth-switch button{border:0;background:transparent;color:#f0b90b;font-size:11px;font-weight:700;cursor:pointer;padding:0 0 0 4px}
        .auth-legal{text-align:center;color:#77818b;font-size:9px;line-height:1.7;margin:19px 0 0}
        @media(max-width:520px){.auth-card{margin:28px auto 20px;padding:24px 20px}.auth-card h1{font-size:23px}}
      `}</style>
    </main>
  );
}
