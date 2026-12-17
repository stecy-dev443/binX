"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ShieldCheck, LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="exchange-page binx-auth-page">
      <ExchangeNav />
      <div className="exchange-container">
        <div className="page-breadcrumb"><Link href="/">BinX</Link><span>/</span> Account access</div>
        <section className="auth-page-heading">
          <div>
            <div className="ex-eyebrow">BINX ACCOUNT</div>
            <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
            <p>{mode === "signin" ? "Sign in to access your BinX account and personal workspace." : "Create your BinX account to get started with your personal workspace."}</p>
          </div>
          <Link className="outline-action" href="/"><ArrowLeft size={15} /> Back to exchange</Link>
        </section>

        <div className="auth-content-grid">
          <section className="auth-context">
            <div className="auth-context-card">
              <div className="auth-context-icon"><ShieldCheck size={22} /></div>
              <div className="ex-eyebrow">YOUR BINX WORKSPACE</div>
              <h2>One account.<br /><span>Your exchange workspace.</span></h2>
              <p>Access your account, view your assets and explore the market tools available across BinX.</p>
              <div className="auth-context-list">
                <div><span className="auth-check">✓</span><span><strong>Account overview</strong><small>Your personal account and verification details.</small></span></div>
                <div><span className="auth-check">✓</span><span><strong>Markets & trading workspace</strong><small>Explore public market data and trading tools.</small></span></div>
                <div><span className="auth-check">✓</span><span><strong>Assets & activity</strong><small>Access your wallet when signed in.</small></span></div>
              </div>
              <div className="auth-preview-note"><LockKeyhole size={15} /><span>Secure account access · Development preview</span></div>
            </div>
            <div className="auth-context-foot"><span className="auth-context-dot" /> BinX account services</div>
          </section>

          <section className="auth-form-column">
            <div className="auth-form-card">
              <div className="auth-form-heading">
                <div className="ex-eyebrow">{mode === "signin" ? "ACCOUNT SIGN IN" : "NEW CUSTOMER"}</div>
                <h2>{mode === "signin" ? "Sign in" : "Create account"}</h2>
                <p>{mode === "signin" ? "Enter your account details below." : "Fill in your details to register."}</p>
              </div>

              <div className="auth-tabs" role="tablist" aria-label="Account access">
                <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); }}>Sign in</button>
                <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create account</button>
              </div>

              <form onSubmit={submit} className="auth-form">
                <label htmlFor="binx-email">Email address</label>
                <div className="auth-input-wrap"><Mail size={16} /><input id="binx-email" required type="email" autoComplete="email" placeholder="Enter your email address" value={email} onChange={e => setEmail(e.target.value)} /></div>

                <label htmlFor="binx-password" className="auth-password-label">Password</label>
                <div className="auth-input-wrap"><LockKeyhole size={16} /><input id="binx-password" required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} /><button className="auth-show" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>

                <button className="primary-action auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"} <ArrowUpRight size={15} /></button>
              </form>

              {message && <p className="auth-message" role="status">{message}</p>}
              <div className="auth-secure-note"><ShieldCheck size={16} /><span>Your account details are handled through secure authentication.</span></div>
            </div>
            <p className="auth-legal">By continuing, you agree to use BinX responsibly. This development preview is not accepting deposits or executing trades.</p>
          </section>
        </div>
      </div>
      <ExchangeFooter />

      <style jsx>{`
        .binx-auth-page{background:#0b0e11;color:#eaecef;min-height:100vh}
        .page-breadcrumb a{color:#c4c9d0}.page-breadcrumb a:hover{color:#f0b90b}
        .auth-page-heading{display:flex;align-items:end;justify-content:space-between;gap:20px;padding:25px 0 30px;border-bottom:1px solid #252a31}
        .auth-page-heading h1{font-size:34px;letter-spacing:-1.3px;margin:9px 0}
        .auth-page-heading p{font-size:13px;color:#929ba5;margin:0;line-height:1.6}
        .auth-content-grid{max-width:1080px;margin:42px auto 68px;display:grid;grid-template-columns:1fr 430px;gap:34px;align-items:center}
        .auth-context-card{background:#151a20;border:1px solid #2b323b;border-radius:10px;padding:30px;box-shadow:0 18px 55px #0003}
        .auth-context-icon{height:43px;width:43px;display:grid;place-items:center;background:#f0b90b16;border:1px solid #f0b90b38;border-radius:8px;color:#f0b90b;margin-bottom:25px}
        .auth-context-card h2{font-size:30px;line-height:1.18;letter-spacing:-1.2px;margin:12px 0}
        .auth-context-card h2 span{color:#f0b90b}
        .auth-context-card>p{font-size:13px;line-height:1.8;color:#929ba5;max-width:440px;margin:0}
        .auth-context-list{display:grid;gap:20px;margin-top:30px}
        .auth-context-list>div{display:flex;align-items:flex-start;gap:12px}
        .auth-check{height:21px;width:21px;flex:none;border-radius:50%;display:grid;place-items:center;color:#f0b90b;background:#f0b90b18;font-size:12px;font-weight:800}
        .auth-context-list strong{display:block;font-size:12px;color:#eaecef;font-weight:700}
        .auth-context-list small{display:block;color:#89939e;font-size:10px;line-height:1.6;margin-top:4px}
        .auth-preview-note{display:flex;align-items:center;gap:9px;margin-top:30px;padding-top:18px;border-top:1px solid #2b323b;color:#aeb7c1;font-size:10px}
        .auth-preview-note svg,.auth-secure-note svg{color:#f0b90b;flex:none}
        .auth-context-foot{display:flex;align-items:center;gap:8px;color:#7f8994;font-size:10px;margin:15px 3px}
        .auth-context-dot{width:6px;height:6px;border-radius:50%;background:#f0b90b;display:inline-block}
        .auth-form-card{background:#151a20;border:1px solid #2b323b;border-radius:10px;padding:28px;box-shadow:0 18px 55px #0004}
        .auth-form-heading h2{font-size:24px;letter-spacing:-.7px;margin:9px 0 5px}
        .auth-form-heading p{font-size:11px;color:#929ba5;margin:0;line-height:1.6}
        .auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:#0b0e11;border:1px solid #303741;border-radius:7px;margin:24px 0}
        .auth-tabs button{height:36px;border:0;border-radius:5px;background:transparent;color:#929ba5;font-size:11px;font-weight:700;cursor:pointer}
        .auth-tabs button.active{background:#f0b90b;color:#17191d}
        .auth-form{display:grid;gap:9px}
        .auth-form label{font-size:11px;color:#c4c9d0;font-weight:650}
        .auth-password-label{margin-top:8px}
        .auth-input-wrap{height:44px;display:flex;align-items:center;gap:10px;padding:0 12px;background:#0b0e11;border:1px solid #303741;border-radius:6px;color:#7f8994}
        .auth-input-wrap:focus-within{border-color:#f0b90b;box-shadow:0 0 0 2px #f0b90b16}
        .auth-input-wrap input{min-width:0;flex:1;height:100%;border:0;outline:0;background:transparent;color:#eaecef;font-size:12px}
        .auth-input-wrap input::placeholder{color:#65707b}
        .auth-show{display:grid;place-items:center;border:0;background:transparent;color:#9aa3ad;cursor:pointer;padding:4px}
        .auth-submit{width:100%;margin-top:13px;border:0;cursor:pointer}
        .auth-submit:disabled{opacity:.6;cursor:wait}
        .auth-message{font-size:11px;line-height:1.6;color:#f0c84b;background:#f0b90b12;border:1px solid #f0b90b35;padding:11px;border-radius:6px;margin:15px 0 0}
        .auth-secure-note{display:flex;align-items:center;gap:9px;margin-top:22px;padding-top:16px;border-top:1px solid #2b323b;color:#929ba5;font-size:10px;line-height:1.6}
        .auth-legal{text-align:center;color:#77818b;font-size:9px;line-height:1.7;margin:14px 6px 0}
        @media(max-width:900px){.auth-content-grid{grid-template-columns:1fr 400px;gap:20px}}
        @media(max-width:720px){.auth-page-heading{align-items:flex-start;flex-direction:column}.auth-content-grid{grid-template-columns:1fr;max-width:500px;margin:26px auto 48px;gap:16px}.auth-context-card{padding:23px}.auth-context-card h2{font-size:26px}.auth-form-card{padding:23px}}
        @media(max-width:420px){.auth-page-heading h1{font-size:29px}.auth-context-card,.auth-form-card{padding:19px}}
      `}</style>
    </main>
  );
}
