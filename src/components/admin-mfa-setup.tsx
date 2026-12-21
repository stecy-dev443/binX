"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminMfaSetup() {
  const router = useRouter();
  const [factorId, setFactorId] = useState("");
  const [secret, setSecret] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function enrollOrUseExisting() {
    setBusy(true); setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      const verified = factors.totp.find(factor => factor.status === "verified");
      if (verified) {
        setFactorId(verified.id);
        setMessage("An authenticator is already enrolled. Enter its current six-digit code.");
      } else {
        const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "BinX administrator" });
        if (error) throw error;
        setFactorId(data.id);
        setSecret(data.totp.secret);
        setQrCode(data.totp.qr_code);
        setMessage("Scan the QR code with your authenticator app, then verify a code.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "MFA setup failed.");
    } finally { setBusy(false); }
  }

  async function verify() {
    if (!factorId || !/^\d{6}$/.test(code)) { setMessage("Enter the six-digit authenticator code."); return; }
    setBusy(true); setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
      if (error) throw error;

      const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") {
        throw new Error("Authenticator verified, but the session has not reached the required security level. Please sign in again and retry.");
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError ?? new Error("Your session could not be confirmed.");
      const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (profileError) throw profileError;
      const destination = profile?.role === "super_admin" ? "/owner" : "/admin";

      setMessage("Authenticator verified. Opening your secure BinX workspace…");
      router.replace(destination);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authenticator verification failed.");
    } finally { setBusy(false); }
  }

  return <section className="market-card" style={{maxWidth:620,marginTop:28}}>
    <h2 style={{marginTop:0}}>Administrator authenticator</h2>
    <p className="hero-copy" style={{fontSize:13}}>A verified TOTP authenticator is required before any privileged financial action is available.</p>
    <button className="btn btn-primary" type="button" disabled={busy} onClick={enrollOrUseExisting}>{busy?"Please wait…":"Set up / use authenticator"}</button>
    {qrCode && <div style={{marginTop:20}}><Image src={qrCode} alt="Authenticator enrollment QR code" width={190} height={190} unoptimized/></div>}
    {secret && <p style={{fontSize:12,overflowWrap:"anywhere"}}>Manual setup key: <strong>{secret}</strong></p>}
    {factorId && <div style={{display:"grid",gap:10,marginTop:20}}>
      <label style={{fontSize:12,color:"var(--muted)"}}>Six-digit authenticator code
        <input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} style={{display:"block",marginTop:7,background:"#090a0b",border:"1px solid #34393d",borderRadius:8,padding:12,color:"#f4f5f2",width:"100%"}}/>
      </label>
      <button className="btn btn-primary" type="button" disabled={busy} onClick={verify}>{busy?"Verifying…":"Verify authenticator"}</button>
    </div>}
    {message && <p role="status" style={{fontSize:12,color:"var(--yellow)",lineHeight:1.6,marginTop:15}}>{message}</p>}
  </section>;
}
