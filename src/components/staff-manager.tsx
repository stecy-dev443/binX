"use client";

import { FormEvent, useEffect, useState } from "react";

type StaffInvite = {
  id: string;
  email: string;
  role: "admin" | "finance_admin" | "compliance_admin" | "support";
  status: "invited" | "accepted" | "revoked" | "expired";
  auth_user_id: string | null;
  created_at: string;
  accepted_at: string | null;
  staff_status: string;
};

const roleLabels: Record<StaffInvite["role"], string> = {
  admin: "Admin",
  finance_admin: "Finance Admin",
  compliance_admin: "KYC Admin",
  support: "Support",
};

export function StaffManager({ ownerMode = false }: { ownerMode?: boolean }) {
  const [items, setItems] = useState<StaffInvite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffInvite["role"]>("finance_admin");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/admin/staff", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load staff.");
      setItems(payload.invitations ?? []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load staff.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialStaff() {
      try {
        const response = await fetch("/api/admin/staff", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load staff.");
        if (active) setItems(payload.invitations ?? []);
      } catch (error) {
        if (active) setNotice(error instanceof Error ? error.message : "Could not load staff.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitialStaff();
    return () => { active = false; };
  }, []);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Invitation failed.");
      setNotice(payload.message || "Invitation sent.");
      setEmail("");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Invitation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function act(body: { action: "suspend" | "reactivate" | "revoke_invitation"; userId?: string; invitationId?: string }) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Action failed.");
      setNotice("Staff access updated.");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-workspace">
      <div className="staff-intro">
        <div><span className="eyebrow">TEAM ACCESS</span><h2>{ownerMode ? "Staff and access control" : "Build your operations team"}</h2>
        <p>{ownerMode ? "Review appointments and manage staff access across the exchange." : "Invite Finance, KYC and Support colleagues. Their permissions activate only after they accept the email invitation."}</p></div>
        <button type="button" className="refresh" onClick={() => { setLoading(true); void load(); }} disabled={busy}>Refresh</button>
      </div>

      <form className="invite-card" onSubmit={invite}>
        <div><span className="eyebrow">NEW STAFF INVITATION</span><h3>Invite a team member</h3></div>
        <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="colleague@example.com" /></label>
        <label>Role<select value={role} onChange={e => setRole(e.target.value as StaffInvite["role"])}>
          {ownerMode && <option value="admin">Admin</option>}
          <option value="finance_admin">Finance Admin</option>
          <option value="compliance_admin">KYC Admin</option>
          <option value="support">Support</option>
        </select></label>
        <button className="primary" disabled={busy}>{busy ? "Working…" : "Send invitation"}</button>
      </form>

      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="staff-list-head"><div><span className="eyebrow">ACCESS REGISTER</span><h3>Team members</h3></div><span className="count">{items.length} records</span></div>
      {loading ? <div className="empty">Loading staff records…</div> : items.length === 0 ? <div className="empty">No staff invitations yet. Invite your first team member above.</div> :
        <div className="staff-table">
          {items.map(item => <article className="staff-row" key={item.id}>
            <div className="staff-avatar">{item.email.slice(0,1).toUpperCase()}</div>
            <div className="staff-details"><strong>{item.email}</strong><span>{roleLabels[item.role]} · {new Date(item.created_at).toLocaleDateString()}</span></div>
            <span className={`status ${item.status}`}>{item.status === "accepted" ? item.staff_status : item.status}</span>
            <div className="staff-actions">
              {item.status === "invited" && <button type="button" disabled={busy} onClick={() => void act({ action: "revoke_invitation", invitationId: item.id })}>Revoke invite</button>}
              {item.status === "accepted" && item.auth_user_id && <>
                {item.staff_status === "suspended"
                  ? <button type="button" disabled={busy} onClick={() => void act({ action: "reactivate", userId: item.auth_user_id! })}>Reactivate</button>
                  : <button type="button" disabled={busy} onClick={() => void act({ action: "suspend", userId: item.auth_user_id! })}>Suspend</button>}
              </>}
            </div>
          </article>)}
        </div>
      }

      <style jsx>{`
        .staff-workspace{display:grid;gap:22px;margin-top:28px;color:#eaecef}
        .staff-intro,.staff-list-head{display:flex;align-items:center;justify-content:space-between;gap:14px}
        .eyebrow{font-size:10px;letter-spacing:1.4px;color:#f0b90b;font-weight:800}
        h2{font-size:26px;letter-spacing:-.8px;margin:8px 0}h3{font-size:17px;margin:7px 0 0}
        p{font-size:12px;line-height:1.6;color:#9aa4af;margin:5px 0 0;max-width:620px}
        .refresh,.staff-actions button{background:#171d24;border:1px solid #303944;color:#d5dbe2;border-radius:6px;padding:9px 12px;font-size:11px;cursor:pointer}
        .invite-card{display:grid;grid-template-columns:1.2fr 1.5fr 1fr auto;align-items:end;gap:12px;padding:18px;background:#151a20;border:1px solid #2b323b;border-radius:9px}
        .invite-card label{display:grid;gap:7px;color:#9aa4af;font-size:10px}
        input,select{height:40px;min-width:0;background:#0b0e11;border:1px solid #303741;border-radius:6px;color:#eaecef;padding:0 10px;font-size:12px}
        .primary{height:40px;background:#f0b90b;border:0;border-radius:6px;color:#17191d;font-size:11px;font-weight:800;padding:0 15px;cursor:pointer}
        button:disabled{opacity:.55;cursor:wait}
        .notice,.empty{padding:14px;border:1px solid #303944;border-radius:7px;background:#12171d;color:#c5cbd2;font-size:12px}
        .count{font-size:11px;color:#8c96a1}
        .staff-table{border:1px solid #29313a;border-radius:9px;overflow:hidden}
        .staff-row{display:flex;align-items:center;gap:12px;padding:13px 15px;border-bottom:1px solid #252d36}
        .staff-row:last-child{border-bottom:0}
        .staff-avatar{width:34px;height:34px;display:grid;place-items:center;border-radius:8px;background:#292319;color:#f0b90b;font-weight:800}
        .staff-details{display:grid;gap:4px;min-width:0;flex:1}.staff-details strong{font-size:12px;overflow-wrap:anywhere}.staff-details span{font-size:10px;color:#8e98a3}
        .status{font-size:9px;text-transform:uppercase;letter-spacing:.6px;padding:5px 7px;border-radius:20px;background:#252d36;color:#bdc5ce}
        .status.accepted{background:#163326;color:#67d59b}.status.invited{background:#302913;color:#e6c25d}.status.revoked,.status.suspended{background:#351d20;color:#ee858b}
        .staff-actions{display:flex;gap:6px}.staff-actions button{padding:7px 9px}
        @media(max-width:760px){.invite-card{grid-template-columns:1fr 1fr}.invite-card>div{grid-column:1/-1}.primary{grid-column:1/-1}.staff-row{flex-wrap:wrap}.staff-actions{width:100%;padding-left:46px}.staff-intro{align-items:flex-start}}
        @media(max-width:440px){.invite-card{grid-template-columns:1fr}.invite-card>div,.primary{grid-column:auto}.status{margin-left:auto}}
      `}</style>
    </section>
  );
}
