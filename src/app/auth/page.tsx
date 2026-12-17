"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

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
    <main className="binx-auth">
      <div className="auth-topbar">
        <Link className="auth-brand" href="/" aria-label="BinX home">
          <span className="auth-brand-mark">B</span>
          <span>bin<span className="auth-brand-x">X</span></span>
        </Link>
        <Link className="auth-back" href="/"><span aria-hidden="true">←</span> Back to exchange</Link>
      </div>

      <div className="auth-layout">
        <section className="auth-showcase">
          <div className="auth-live"><span className="auth-live-dot" /> THE BINX EXCHANGE</div>
          <h1>Make your next<br /><span>move count.</span></h1>
          <p className="auth-showcase-copy">One account. A clearer view of the markets. Your crypto journey starts here.</p>
          <div className="auth-market-panel">
            <div className="auth-panel-head"><span>MARKET SNAPSHOT</span><span className="auth-panel-live"><i /> MARKET VIEW</span></div>
            <div className="auth-market-row">
              <div className="auth-coin"><b>₿</b></div><div className="auth-asset"><strong>Bitcoin</strong><small>BTC / USDT</small></div>
              <div className="auth-spark" aria-hidden="true"><svg viewBox="0 0 110 34"><path d="M2 26 L13 22 L23 25 L34 12 L44 17 L55 9 L65 15 L76 7 L87 12 L98 4 L108 8" /></svg></div><span className="auth-market-tag">BTC</span>
            </div>
            <div className="auth-market-row">
              <div className="auth-coin eth"><b>◆</b></div><div className="auth-asset"><strong>Ethereum</strong><small>ETH / USDT</small></div>
              <div className="auth-spark muted-spark" aria-hidden="true"><svg viewBox="0 0 110 34"><path d="M2 8 L13 14 L23 10 L34 19 L44 14 L55 24 L65 17 L76 23 L87 15 L98 21 L108 18" /></svg></div><span className="auth-market-tag">ETH</span>
            </div>
            <div className="auth-panel-foot"><span>Built for a smarter exchange experience</span><span>BINX ↗</span></div>
          </div>
          <div className="auth-trust-line"><span>◈</span> Designed around account security and clarity</div>
        </section>

        <section className="auth-form-wrap">
          <div className="auth-form-card">
            <div className="auth-form-eyebrow">{mode === "signin" ? "WELCOME BACK" : "JOIN THE EXCHANGE"}</div>
            <h2>{mode === "signin" ? "Sign in to BinX" : "Create your BinX account"}</h2>
            <p className="auth-form-sub">{mode === "signin" ? "Good to have you back. Pick up where you left off." : "Set up your account and get started with BinX."}</p>
            <div className="auth-tabs" role="tablist" aria-label="Account access">
              <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); }}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create account</button>
            </div>
            <form onSubmit={submit} className="auth-form">
              <label htmlFor="binx-email">Email address</label>
              <div className="auth-input-wrap"><span aria-hidden="true">✉</span><input id="binx-email" required type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div className="auth-password-label"><label htmlFor="binx-password">Password</label></div>
              <div className="auth-input-wrap"><span aria-hidden="true">⌑</span><input id="binx-password" required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} /><button className="auth-show" type="button" onClick={() => setShowPassword(v => !v)}>{showPassword ? "Hide" : "Show"}</button></div>
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"} <span aria-hidden="true">→</span></button>
            </form>
            {message && <p className="auth-message" role="status">{message}</p>}
            <div className="auth-secure-note"><span>♢</span><p>Your account access is protected by secure authentication.</p></div>
          </div>
          <p className="auth-legal">By continuing, you agree to use BinX responsibly. This development preview is not accepting deposits or executing trades.</p>
        </section>
      </div>
      <footer className="auth-footer"><span>© {new Date().getFullYear()} BinX Exchange</span><span>TRADE WITH CLARITY.</span></footer>

      <style jsx>{`
        .binx-auth{min-height:100vh;background:radial-gradient(ellipse at 17% 28%,rgba(207,157,57,.12),transparent 38%),radial-gradient(ellipse at 88% 84%,rgba(111,77,30,.13),transparent 34%),#090a0c;color:#f5f2e9;padding:0 clamp(20px,6vw,88px);display:flex;flex-direction:column;overflow:hidden}
        .auth-topbar{height:86px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.08)}
        .auth-brand{display:flex;align-items:center;gap:11px;color:#f8f5ed;text-decoration:none;font-size:25px;font-weight:850;letter-spacing:-1.3px}
        .auth-brand-mark{height:36px;width:36px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(145deg,#f1ca70,#b9872e);color:#15110a;font-size:24px;font-weight:950;box-shadow:0 5px 24px #d9a83b30}
        .auth-brand-x{color:#d7ad58}.auth-back{color:#b8b6af;text-decoration:none;font-size:13px;display:flex;gap:9px;align-items:center}.auth-back:hover{color:#f0c76e}
        .auth-layout{width:min(1160px,100%);margin:auto;display:grid;grid-template-columns:1.08fr .92fr;gap:clamp(48px,8vw,120px);align-items:center;padding:62px 0 55px}
        .auth-live{font-size:10px;letter-spacing:2.4px;color:#d8b66d;font-weight:800;display:flex;align-items:center;gap:10px}.auth-live-dot,.auth-panel-live i{width:7px;height:7px;border-radius:50%;background:#d8ad50;box-shadow:0 0 12px #d8ad50;display:inline-block}
        .auth-showcase h1{font-size:clamp(46px,6vw,76px);line-height:.99;letter-spacing:-4px;margin:25px 0 20px;font-weight:850}.auth-showcase h1 span{color:#d8b15f}
        .auth-showcase-copy{max-width:420px;color:#aaa9a3;font-size:15px;line-height:1.8;margin:0 0 34px}
        .auth-market-panel{max-width:480px;border:1px solid rgba(218,177,95,.23);border-radius:17px;background:linear-gradient(135deg,rgba(28,27,24,.94),rgba(15,16,17,.96));padding:19px 20px 13px;box-shadow:0 24px 70px #0007}
        .auth-panel-head,.auth-panel-foot{display:flex;align-items:center;justify-content:space-between;color:#77766f;font-size:9px;letter-spacing:1.5px;font-weight:800}.auth-panel-live{color:#b5a47e;display:flex;align-items:center;gap:7px;font-size:8px}.auth-panel-live i{width:5px;height:5px}
        .auth-market-row{display:flex;align-items:center;gap:12px;padding:17px 0;border-bottom:1px solid rgba(255,255,255,.06)}.auth-coin{width:35px;height:35px;border-radius:50%;display:grid;place-items:center;background:#f0a928;color:#17130b;font-size:21px}.auth-coin.eth{background:#343b56;color:#b7c5f4;font-size:17px}.auth-asset{display:grid;gap:4px;min-width:83px}.auth-asset strong{font-size:12px}.auth-asset small{font-size:10px;color:#77766f}.auth-spark{flex:1;max-width:110px}.auth-spark svg{width:100%;height:34px;overflow:visible}.auth-spark path{fill:none;stroke:#d6ad5b;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.muted-spark path{stroke:#8994b7}.auth-market-tag{font-size:9px;color:#9a978e;border:1px solid #37352f;border-radius:5px;padding:5px 7px}.auth-panel-foot{padding-top:13px;font-size:8px;letter-spacing:.6px}.auth-panel-foot span:last-child{color:#d5b36c}
        .auth-trust-line{margin-top:25px;color:#85837c;font-size:11px;display:flex;align-items:center;gap:9px}.auth-trust-line span{color:#d5b36c;font-size:16px}
        .auth-form-wrap{width:100%;max-width:440px;justify-self:end}.auth-form-card{border:1px solid rgba(221,184,105,.2);border-radius:20px;padding:clamp(25px,4vw,39px);background:linear-gradient(150deg,rgba(26,27,28,.98),rgba(15,16,17,.98));box-shadow:0 28px 90px #0008}
        .auth-form-eyebrow{font-size:9px;letter-spacing:2px;color:#d7b15e;font-weight:850}.auth-form-card h2{font-size:29px;letter-spacing:-1.1px;margin:12px 0 8px}.auth-form-sub{font-size:12px;line-height:1.7;color:#96958f;margin:0}
        .auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:5px;background:#0b0c0d;border:1px solid #2b2c2b;border-radius:10px;margin:27px 0 25px}.auth-tabs button{border:0;border-radius:7px;padding:11px 8px;background:transparent;color:#898880;font-size:11px;font-weight:750;cursor:pointer}.auth-tabs button.active{background:linear-gradient(135deg,#e6c16f,#bd913e);color:#17130b;box-shadow:0 4px 15px #c79a4430}
        .auth-form{display:grid;gap:10px}.auth-form label{font-size:11px;color:#d0cec6;font-weight:650}.auth-input-wrap{height:48px;display:flex;align-items:center;gap:10px;border:1px solid #373834;background:#0d0e0f;border-radius:9px;padding:0 13px;color:#a58a51}.auth-input-wrap:focus-within{border-color:#cba453;box-shadow:0 0 0 3px #cba45318}.auth-input-wrap input{min-width:0;flex:1;height:100%;border:0;outline:0;background:transparent;color:#f5f2e9;font-size:12px}.auth-input-wrap input::placeholder{color:#62625d}.auth-password-label{margin-top:7px}.auth-show{border:0;background:transparent;color:#d6b66e;font-size:10px;font-weight:750;cursor:pointer}
        .auth-submit{height:49px;margin-top:12px;border:0;border-radius:9px;background:linear-gradient(110deg,#e7c475,#c49642);color:#17130b;font-weight:850;font-size:12px;cursor:pointer;display:flex;justify-content:center;align-items:center;gap:12px;box-shadow:0 8px 25px #c4964230;transition:transform .2s,filter .2s}.auth-submit:hover{transform:translateY(-1px);filter:brightness(1.07)}.auth-submit:disabled{opacity:.6;cursor:wait;transform:none}
        .auth-message{font-size:11px;line-height:1.6;color:#e5c477;background:#c49a3a12;border:1px solid #c49a3a35;padding:11px;border-radius:8px;margin:15px 0 0}
        .auth-secure-note{display:flex;gap:10px;align-items:center;border-top:1px solid #2d2e2b;margin-top:24px;padding-top:18px;color:#d1b36e}.auth-secure-note p{font-size:10px;color:#8d8c84;line-height:1.5;margin:0}
        .auth-legal{text-align:center;color:#77766f;font-size:9px;line-height:1.7;margin:15px 10px 0}.auth-footer{border-top:1px solid rgba(255,255,255,.07);padding:19px 0;display:flex;justify-content:space-between;color:#66665f;font-size:9px;letter-spacing:.7px}.auth-footer span:last-child{color:#b59a60;letter-spacing:1.5px;font-weight:800}
        @media(max-width:850px){.auth-layout{grid-template-columns:1fr;gap:38px;padding:43px 0}.auth-showcase{text-align:center}.auth-showcase-copy{margin-left:auto;margin-right:auto}.auth-market-panel{margin:auto;text-align:left}.auth-trust-line{justify-content:center}.auth-form-wrap{justify-self:center}.auth-showcase h1{font-size:clamp(44px,10vw,64px)}}
        @media(max-width:520px){.binx-auth{padding:0 18px}.auth-topbar{height:70px}.auth-brand{font-size:22px}.auth-brand-mark{height:32px;width:32px}.auth-back{font-size:11px}.auth-layout{gap:30px;padding:35px 0}.auth-showcase h1{letter-spacing:-2.5px;margin:18px 0 13px}.auth-showcase-copy{font-size:13px;margin-bottom:24px}.auth-market-panel{padding:15px 13px}.auth-form-card{padding:25px 20px}.auth-form-card h2{font-size:25px}.auth-footer{font-size:8px}}
        @media(prefers-reduced-motion:reduce){.auth-submit{transition:none}}
      `}</style>
    </main>
  );
}
