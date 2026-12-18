"use client";

import { useEffect, useState } from "react";

type KycCase = {
  id: string;
  user_id: string;
  customerEmail: string | null;
  full_legal_name: string | null;
  date_of_birth: string | null;
  identity_document_type: string;
  issuing_country: string;
  status: string;
  automation_status: string;
  automation_provider: string | null;
  automation_flags: unknown[];
  submitted_at: string;
  documents: string[];
  selfieUrl: string | null;
};

export function KycReviewQueue() {
  const [cases, setCases] = useState<KycCase[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const response = await fetch("/api/admin/kyc", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load KYC cases.");
      setCases(payload.cases ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load KYC cases.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialCases() {
      try {
        const response = await fetch("/api/admin/kyc", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load KYC cases.");
        if (active) setCases(payload.cases ?? []);
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "Could not load KYC cases.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitialCases();
    return () => { active = false; };
  }, []);

  async function decide(item: KycCase, decision: "approved" | "rejected" | "needs_more_info") {
    const reason = reasons[item.id]?.trim() ?? "";
    if ((decision === "approved" || decision === "rejected") && !window.confirm("Confirm " + decision + " for " + (item.full_legal_name || item.customerEmail || "this customer") + "?")) return;
    if (!reason) { setMessage("Add a reviewer reason before saving this decision."); return; }
    setBusy(item.id); setMessage("");
    try {
      const response = await fetch("/api/admin/kyc", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: item.id, decision, reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Decision could not be saved.");
      setCases(current => current.filter(row => row.id !== item.id));
      setMessage("KYC case " + decision.replace(/_/g, " ") + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Decision could not be saved.");
    } finally { setBusy(""); }
  }

  return <section className="kyc-queue">
    <div className="queue-head"><div><span className="eyebrow">IDENTITY REVIEW</span><h2>KYC verification queue</h2><p>Automated results are advisory only. A reviewer makes the final decision.</p></div><button type="button" onClick={() => { setLoading(true); setMessage(""); void load(); }} disabled={busy !== ""}>Refresh</button></div>
    {message && <div className="notice" role="status">{message}</div>}
    {loading ? <div className="empty">Loading verification cases…</div> : cases.length === 0 ? <div className="empty">No pending identity reviews.</div> :
      cases.map(item => <article className="case-card" key={item.id}>
        <div className="case-top"><div><span className="eyebrow">{item.identity_document_type.replace(/_/g," ").toUpperCase()} · {item.issuing_country}</span><h3>{item.full_legal_name || "Customer verification"}</h3><small>{item.customerEmail || "Email unavailable"} · {item.date_of_birth ? "DOB " + new Date(item.date_of_birth + "T00:00:00").toLocaleDateString() : "Date of birth not provided"}</small><small>Case {item.id} · {new Date(item.submitted_at).toLocaleString()}</small></div><span className="automation">{item.automation_status === "not_configured" ? "AUTOMATION NOT CONNECTED" : "AUTO CHECK: " + item.automation_status.toUpperCase()}</span></div>
        {item.automation_flags?.length > 0 && <p className="flags">Automated flags: {item.automation_flags.map(String).join(", ")}</p>}
        <div className="documents">
          {item.documents.map((url, index) => <a href={url} target="_blank" rel="noreferrer" key={url}>Open document {index + 1}</a>)}
          {item.selfieUrl && <a href={item.selfieUrl} target="_blank" rel="noreferrer">Open selfie</a>}
          {item.documents.length === 0 && !item.selfieUrl && <span>No secure document files attached to this case.</span>}
        </div>
        <label>Reviewer note<textarea rows={2} value={reasons[item.id] ?? ""} onChange={e => setReasons(current => ({...current,[item.id]:e.target.value}))} placeholder="Record why this decision is appropriate or what evidence is still needed." /></label>
        <div className="actions">
          <button className="approve" disabled={busy === item.id} onClick={() => void decide(item,"approved")}>Approve</button>
          <button disabled={busy === item.id} onClick={() => void decide(item,"needs_more_info")}>Request information</button>
          <button className="reject" disabled={busy === item.id} onClick={() => void decide(item,"rejected")}>Reject</button>
        </div>
      </article>)
    }
    <style jsx>{`
      .kyc-queue{display:grid;gap:16px;margin-top:28px;color:#eaecef}.queue-head,.case-top{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap}
      .eyebrow{font-size:10px;letter-spacing:1.3px;color:#f0b90b;font-weight:800}h2{font-size:25px;margin:7px 0}h3{font-size:16px;margin:8px 0}p{font-size:12px;color:#9aa4af;line-height:1.6;margin:4px 0}
      small{font-size:10px;color:#8e98a3}.queue-head button,.actions button{border:1px solid #333d48;border-radius:6px;background:#171d24;color:#d7dde4;padding:9px 12px;font-size:11px;cursor:pointer}
      .case-card,.empty,.notice{padding:17px;border:1px solid #2b333d;background:#151a20;border-radius:9px}.automation{font-size:9px;color:#e5c15d;background:#302913;border-radius:20px;padding:6px 8px;letter-spacing:.5px}
      .documents{display:flex;gap:10px;flex-wrap:wrap;margin:15px 0}.case-top>div{min-width:0}.case-top small{display:block;overflow-wrap:anywhere;margin-top:4px}.documents a{color:#f0b90b;font-size:11px;text-decoration:underline}.documents span{font-size:11px;color:#8e98a3}
      label{display:grid;gap:7px;font-size:10px;color:#9aa4af}textarea{background:#0b0e11;border:1px solid #303741;border-radius:6px;color:#eaecef;padding:10px;resize:vertical;font:inherit;font-size:12px}
      .actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.actions .approve{background:#163326;color:#67d59b;border-color:#27543c}.actions .reject{background:#351d20;color:#ee858b;border-color:#603238}.actions button:disabled{opacity:.5}
      .flags{color:#e6c25d}.notice,.empty{font-size:12px;color:#cbd2d9}
    `}</style>
  </section>;
}
