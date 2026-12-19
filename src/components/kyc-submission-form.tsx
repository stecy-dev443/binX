"use client";

import { FormEvent, useEffect, useState } from "react";
import { FileCheck2, ShieldCheck, UploadCloud } from "lucide-react";

type KycCase = {
  id: string;
  status: string;
  identity_document_type: string;
  issuing_country: string;
  submitted_at: string;
  reviewed_at: string | null;
  review_reason: string | null;
  expires_at: string | null;
  automation_status: string;
};

const statusCopy: Record<string, { title: string; detail: string }> = {
  pending: { title: "Under review", detail: "Your documents have been submitted securely. Our compliance team will review them." },
  needs_more_info: { title: "More information needed", detail: "Please read the review note and submit the requested evidence." },
  approved: { title: "Identity verified", detail: "Your identity verification has been approved." },
  rejected: { title: "Verification not approved", detail: "Review the note below before submitting a new application." },
  suspended: { title: "Verification paused", detail: "Contact BinX support for assistance with this case." },
  expired: { title: "Verification expired", detail: "Submit updated identity documents to renew your verification." }
};

export function KycSubmissionForm({ workflowEnabled }: { workflowEnabled: boolean }) {
  const [kycCase, setKycCase] = useState<KycCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusUnavailable, setStatusUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fullLegalName, setFullLegalName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [documentType, setDocumentType] = useState<"national_id" | "passport">("national_id");
  const [issuingCountry, setIssuingCountry] = useState("KE");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);

  async function loadStatus() {
    try {
      const response = await fetch("/api/kyc", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Verification status could not be loaded.");
      setKycCase(payload.case ?? null);
      setStatusUnavailable(false);
    } catch (error) {
      setStatusUnavailable(true);
      setMessage(error instanceof Error ? error.message : "Verification status could not be loaded.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/kyc", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Verification status could not be loaded.");
        if (active) { setKycCase(payload.case ?? null); setStatusUnavailable(false); }
      })
      .catch(error => {
        if (active) {
          setStatusUnavailable(true);
          setMessage(error instanceof Error ? error.message : "Verification status could not be loaded.");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!identityDocument || !selfie) {
      setMessage("Choose your identity document and a clear selfie before submitting.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const body = new FormData();
      body.set("fullLegalName", fullLegalName);
      body.set("dateOfBirth", dateOfBirth);
      body.set("documentType", documentType);
      body.set("issuingCountry", issuingCountry);
      body.set("consent", consent ? "true" : "false");
      body.set("identityDocument", identityDocument);
      body.set("selfie", selfie);
      const response = await fetch("/api/kyc", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Verification could not be submitted.");
      setMessage("Your identity documents were submitted securely.");
      setIdentityDocument(null);
      setSelfie(null);
      setConsent(false);
      formElement.reset();
      setFullLegalName("");
      setDateOfBirth("");
      await loadStatus();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification could not be submitted. Please try again.");
    } finally { setBusy(false); }
  }

  const status = kycCase?.status ?? "not_started";
  const copy = statusCopy[status];

  return <section className="kyc-customer-workspace" aria-labelledby="kyc-customer-title">
    <div className="kyc-customer-heading">
      <div><span className="customer-eyebrow">ACCOUNT VERIFICATION</span><h2 id="kyc-customer-title">Identity verification</h2><p>Submit a Kenyan National ID or passport and a selfie. Your documents are stored privately and reviewed by BinX compliance staff. You can skip this for now, but withdrawals and other restricted actions require approval.</p></div>
      <span className="kyc-customer-icon"><ShieldCheck size={22}/></span>
    </div>
    {loading ? <div className="kyc-customer-state">Loading your verification status…</div>
    : statusUnavailable ? <div className="kyc-customer-state" role="alert"><strong>Verification status unavailable</strong><p>We could not safely confirm your current case. Please retry before submitting documents.</p><button type="button" className="customer-primary-link" onClick={() => { setLoading(true); setStatusUnavailable(false); setMessage(""); void loadStatus(); }}>Try again</button></div>
    : copy ? <div className={"kyc-customer-state kyc-status-" + status}>
        <div className="kyc-customer-state-title"><FileCheck2 size={18}/><strong>{copy.title}</strong></div>
        <p>{copy.detail}</p>
        {kycCase?.submitted_at && <small>Submitted {new Date(kycCase.submitted_at).toLocaleString()}</small>}
        {kycCase?.review_reason && <div className="kyc-review-note"><strong>Review note</strong><p>{kycCase.review_reason}</p></div>}
        {kycCase?.expires_at && <small>Valid until {new Date(kycCase.expires_at).toLocaleDateString()}</small>}
      </div>
    : <div className="kyc-customer-state"><strong>Not started</strong><p>You can complete verification later. Some account actions will remain restricted until your identity is approved.</p></div>}
    {!loading && !statusUnavailable && !workflowEnabled && status !== "approved" && status !== "pending" && status !== "suspended" && (
      <div className="kyc-customer-state" role="status"><strong>Verification submissions temporarily unavailable</strong><p>Your existing case status is still available, but new documents cannot be accepted safely while the verification service is being prepared. Please do not send identity documents through chat or email.</p></div>
    )}
    {workflowEnabled && !loading && !statusUnavailable && status !== "approved" && status !== "pending" && status !== "suspended" && (
      <form className="kyc-customer-form" onSubmit={submit}>
        <div className="kyc-form-grid">
          <label>Full legal name<input required minLength={2} maxLength={120} autoComplete="name" value={fullLegalName} onChange={e=>setFullLegalName(e.target.value)} placeholder="As shown on your document"/></label>
          <label>Date of birth<input required type="date" value={dateOfBirth} onChange={e=>setDateOfBirth(e.target.value)} /></label>
          <label>Document type<select value={documentType} onChange={e=>setDocumentType(e.target.value as "national_id" | "passport")}><option value="national_id">Kenyan National ID</option><option value="passport">Passport</option></select></label>
          <label>Issuing country<input required minLength={2} maxLength={2} value={issuingCountry} onChange={e=>setIssuingCountry(e.target.value.toUpperCase())} placeholder="KE"/></label>
        </div>
        <div className="kyc-upload-grid">
          <label className="kyc-upload"><UploadCloud size={19}/><strong>Identity document</strong><span>JPG, PNG, WebP or PDF · Max 2 MB</span><input required type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setIdentityDocument(e.target.files?.[0] ?? null)}/><small>{identityDocument?.name ?? "Choose ID or passport file"}</small></label>
          <label className="kyc-upload"><UploadCloud size={19}/><strong>Selfie photograph</strong><span>JPG, PNG or WebP · Max 2 MB</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setSelfie(e.target.files?.[0] ?? null)}/><small>{selfie?.name ?? "Choose a clear selfie"}</small></label>
        </div>
        <label className="kyc-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I confirm these details are accurate and agree to BinX processing my identity documents for verification and account security.</span></label>
        <p className="kyc-privacy-note">Your files are private and visible only to authorized verification reviewers. Never send identity documents through chat or email.</p>
        <button className="customer-primary-link" type="submit" disabled={busy}>{busy ? "Submitting securely…" : "Submit for verification"}</button>
      </form>
    )}
    {message && <p className="kyc-customer-message" role="status">{message}</p>}
    <style jsx>{`
      .kyc-customer-workspace{padding:22px;border:1px solid #303941;border-radius:14px;background:linear-gradient(145deg,#171d22,#111619);color:#eaecef}
      .kyc-customer-heading{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}.kyc-customer-heading h2{font-size:21px;margin:7px 0}.kyc-customer-heading p,.kyc-customer-state p{max-width:700px;color:#98a3ac;font-size:11px;line-height:1.7;margin:0}
      .kyc-customer-icon{width:42px;height:42px;display:grid;place-items:center;flex:none;border:1px solid #655322;border-radius:11px;background:#2a2417;color:#f0c34b}
      .kyc-customer-state{margin:18px 0;padding:15px;border:1px solid #35404a;border-radius:9px;background:#10161b}.kyc-customer-state-title{display:flex;align-items:center;gap:9px;color:#e9c35d;font-size:13px;margin-bottom:6px}.kyc-customer-state>strong{font-size:13px}.kyc-customer-state small{display:block;color:#75818b;font-size:10px;margin-top:8px}
      .kyc-status-approved{border-color:#285c43;background:#10241b}.kyc-status-approved .kyc-customer-state-title{color:#6ed7a0}.kyc-status-rejected{border-color:#62353a}.kyc-status-needs_more_info{border-color:#665322}
      .kyc-review-note{margin-top:12px;padding:11px;border-left:2px solid #d9a92d;background:#211e16}.kyc-review-note strong{font-size:10px;color:#e9c35d}.kyc-review-note p{margin-top:5px}
      .kyc-customer-form{display:grid;gap:16px;margin-top:18px}.kyc-form-grid,.kyc-upload-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .kyc-form-grid label{display:grid;gap:7px;color:#aeb8c0;font-size:10px;font-weight:700}.kyc-form-grid input,.kyc-form-grid select{width:100%;min-height:42px;padding:0 11px;border:1px solid #36414a;border-radius:7px;background:#0b1014;color:#eaecef;font-size:12px}
      .kyc-upload{min-width:0;display:grid;gap:7px;padding:15px;border:1px dashed #655322;border-radius:9px;background:#151b20;color:#f0c34b}.kyc-upload strong{font-size:11px;color:#eaecef}.kyc-upload span,.kyc-upload small{font-size:9px;color:#929da5;overflow-wrap:anywhere}.kyc-upload input{width:100%;font-size:10px;color:#aeb8c0}.kyc-upload input::file-selector-button{margin-right:8px;padding:7px 9px;border:1px solid #665522;border-radius:5px;background:#2a2417;color:#f3cd65;font-size:9px}
      .kyc-consent{display:flex;align-items:flex-start;gap:9px;color:#b5bec5;font-size:10px;line-height:1.6}.kyc-consent input{margin-top:2px;accent-color:#f0b90b;flex:none}
      .kyc-privacy-note{font-size:10px;color:#89959d;line-height:1.6;margin:0}.kyc-customer-form button{width:max-content;max-width:100%;border:0;cursor:pointer}.kyc-customer-form button:disabled{opacity:.55;cursor:wait}
      .kyc-customer-message{margin:13px 0 0;padding:10px;border-radius:7px;background:#f0b90b12;border:1px solid #f0b90b35;color:#f0ce69;font-size:10px;line-height:1.6}
      @media(max-width:640px){.kyc-customer-workspace{padding:16px}.kyc-form-grid,.kyc-upload-grid{grid-template-columns:1fr}.kyc-customer-heading h2{font-size:19px}.kyc-customer-form button{width:100%;min-height:44px}}
    `}</style>
  </section>;
}
