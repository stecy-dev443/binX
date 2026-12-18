"use client";

import { useEffect, useState } from "react";
import { Copy, Check, ShieldCheck, Wallet, RefreshCw } from "lucide-react";

type Profile = {
  customerId: string;
  displayName: string | null;
  username: string | null;
  phoneNumber: string | null;
  countryCode: string | null;
  email: string | null;
  createdAt: string;
};
type CryptoAddress = {
  id: string;
  asset_code: string;
  network_code: string;
  address: string;
  memo_label: string | null;
  provider: string;
  verified_at: string;
};

export function AccountIdentityPanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [addresses, setAddresses] = useState<CryptoAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [addressUnavailable, setAddressUnavailable] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [profileResponse, addressResponse] = await Promise.all([
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/crypto-deposit-addresses", { cache: "no-store" })
      ]);
      const profilePayload = await profileResponse.json();
      if (!profileResponse.ok) throw new Error(profilePayload.error ?? "Account profile could not be loaded.");
      setProfile(profilePayload.profile);
      if (addressResponse.ok) {
        const addressPayload = await addressResponse.json();
        setAddresses(Array.isArray(addressPayload.addresses) ? addressPayload.addresses : []);
        setAddressUnavailable(false);
      } else {
        setAddressUnavailable(true);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account details could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/profile", { cache: "no-store" }),
      fetch("/api/crypto-deposit-addresses", { cache: "no-store" })
    ]).then(async ([profileResponse, addressResponse]) => {
      const profilePayload = await profileResponse.json();
      if (!profileResponse.ok) throw new Error(profilePayload.error ?? "Account profile could not be loaded.");
      if (!active) return;
      setProfile(profilePayload.profile);
      if (addressResponse.ok) {
        const addressPayload = await addressResponse.json();
        if (active) {
          setAddresses(Array.isArray(addressPayload.addresses) ? addressPayload.addresses : []);
          setAddressUnavailable(false);
        }
      } else if (active) {
        setAddressUnavailable(true);
      }
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Account details could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function copyValue(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(current => current === key ? "" : current), 1800);
    } catch {
      setError("Clipboard access is unavailable. Select and copy the value manually.");
    }
  }

  return <section className="bx-identity-panel" aria-labelledby="bx-identity-title">
    <div className="bx-identity-heading">
      <div><span className="customer-eyebrow">YOUR BINX IDENTITY</span><h2 id="bx-identity-title">Personal account details</h2><p>Your unique customer number and verified receiving addresses.</p></div>
      <button type="button" className="bx-identity-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> Refresh</button>
    </div>
    {loading ? <div className="bx-identity-loading"><RefreshCw size={17} className="chart-spin"/> Loading your account details…</div> : error ? <div className="customer-info-panel" role="alert"><p>{error}</p><button type="button" onClick={() => void load()}>Try again</button></div> : profile && <>
      <div className="bx-customer-id-card">
        <div className="bx-customer-id-icon">BX</div>
        <div className="bx-customer-id-copy"><span>BINX CUSTOMER ID</span><strong>{profile.customerId}</strong><small>Unique account reference · Keep this ID for support enquiries</small></div>
        <button type="button" onClick={() => void copyValue(profile.customerId, "customer")} aria-label="Copy BinX customer ID">{copied === "customer" ? <Check size={17}/> : <Copy size={17}/>}<span>{copied === "customer" ? "Copied" : "Copy ID"}</span></button>
      </div>
      <div className="bx-identity-details">
        <div><span>Full name</span><strong>{profile.displayName || "Not added yet"}</strong></div>
        <div><span>Email address</span><strong>{profile.email || "Not available"}</strong></div>
        <div><span>Username</span><strong>{profile.username ? "@" + profile.username : "Not set"}</strong></div>
        <div><span>Phone number</span><strong>{profile.phoneNumber || "Not added yet"}</strong></div>
        <div><span>Account created</span><strong>{new Date(profile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</strong></div>
        <div><span>Account type</span><strong>Personal</strong></div>
      </div>
    </>}
    <div className="bx-crypto-address-section">
      <div className="bx-crypto-heading"><div><span className="customer-eyebrow">CRYPTO FUNDING</span><h3>Deposit addresses</h3></div><span className="bx-crypto-security"><ShieldCheck size={14}/> Verified only</span></div>
      {addressUnavailable ? <p className="bx-crypto-empty">Address service is temporarily unavailable. Please refresh later.</p> : addresses.length ? <div className="bx-crypto-address-list">{addresses.map(item => <article className="bx-crypto-address" key={item.id}><div className="bx-crypto-coin"><Wallet size={17}/></div><div className="bx-crypto-address-info"><strong>{item.asset_code} <small>{item.network_code}</small></strong><code>{item.address}</code>{item.memo_label && <span>Memo / tag: {item.memo_label}</span>}</div><button type="button" onClick={() => void copyValue(item.address, item.id)} aria-label={`Copy ${item.asset_code} deposit address`}>{copied === item.id ? <Check size={16}/> : <Copy size={16}/>}</button></article>)}</div> : <div className="bx-crypto-empty"><Wallet size={21}/><strong>No crypto deposit addresses are active yet</strong><p>BinX will display an address here only after its asset network and custody provider have been configured and the address verified. Never send funds to an address supplied outside this account.</p></div>}
    </div>
    <style jsx>{`
      .bx-identity-panel{display:grid;gap:17px;padding:23px;border:1px solid #2b353c;border-radius:14px;background:linear-gradient(145deg,#151b20,#101519)}
      .bx-identity-heading,.bx-crypto-heading{display:flex;justify-content:space-between;align-items:center;gap:14px}
      .bx-identity-heading h2,.bx-crypto-heading h3{font-size:18px;margin:7px 0 4px;letter-spacing:-.4px}
      .bx-identity-heading p{font-size:11px;color:#929da5;margin:0}
      .bx-identity-refresh{display:flex;align-items:center;gap:7px;border:1px solid #354149;border-radius:8px;padding:9px 11px;background:#ffffff08;color:#dce2e5;font-size:11px}
      .bx-customer-id-card{display:flex;align-items:center;gap:14px;padding:17px;border:1px solid #594b20;border-radius:12px;background:linear-gradient(105deg,rgba(240,185,11,.12),rgba(240,185,11,.025))}
      .bx-customer-id-icon{width:44px;height:44px;display:grid;place-items:center;border-radius:12px;background:#f0b90b;color:#141414;font-size:17px;font-weight:950}
      .bx-customer-id-copy{display:grid;gap:4px;min-width:0;flex:1}
      .bx-customer-id-copy span{font-size:9px;letter-spacing:1.2px;color:#c6b16a;font-weight:800}
      .bx-customer-id-copy strong{font-size:22px;letter-spacing:1.4px}
      .bx-customer-id-copy small{font-size:10px;color:#9ca7ad}
      .bx-customer-id-card button,.bx-crypto-address button{display:flex;align-items:center;gap:7px;border:1px solid #66551f;border-radius:8px;background:#f0b90b12;color:#f0c84f;padding:9px 11px;font-size:10px;font-weight:750}
      .bx-identity-details{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;border:1px solid #273139;border-radius:10px;overflow:hidden;background:#273139}
      .bx-identity-details>div{display:grid;gap:6px;min-width:0;padding:13px;background:#12181c}
      .bx-identity-details span{font-size:9px;color:#84919a;text-transform:uppercase;letter-spacing:.6px}
      .bx-identity-details strong{font-size:11px;overflow-wrap:anywhere}
      .bx-crypto-address-section{display:grid;gap:12px;padding-top:5px}
      .bx-crypto-security{display:flex;align-items:center;gap:6px;color:#a9b6ae;font-size:10px}
      .bx-crypto-security svg{color:#0ecb81}
      .bx-crypto-empty{display:grid;justify-items:start;gap:8px;padding:17px;border:1px dashed #3a454c;border-radius:10px;color:#9aa6ad;font-size:11px;line-height:1.6}
      .bx-crypto-empty svg{color:#f0b90b}
      .bx-crypto-empty strong{color:#e7ecef;font-size:12px}
      .bx-crypto-empty p{margin:0;max-width:650px}
      .bx-crypto-address-list{display:grid;gap:9px}
      .bx-crypto-address{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #2c373e;border-radius:10px;background:#0d1215}
      .bx-crypto-coin{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:#f0b90b15;color:#f0b90b;flex:none}
      .bx-crypto-address-info{display:grid;gap:5px;min-width:0;flex:1}
      .bx-crypto-address-info>strong{font-size:11px}
      .bx-crypto-address-info small{margin-left:7px;color:#9ba6ad;font-size:9px;font-weight:500}
      .bx-crypto-address-info code{font-size:10px;color:#b9c4ca;overflow-wrap:anywhere}
      .bx-crypto-address-info>span{font-size:9px;color:#a9b4ba}
      @media(max-width:650px){.bx-identity-panel{padding:16px}.bx-identity-details{grid-template-columns:repeat(2,minmax(0,1fr))}.bx-customer-id-card{flex-wrap:wrap}.bx-customer-id-copy strong{font-size:19px}.bx-customer-id-card button{margin-left:auto}.bx-identity-heading{align-items:flex-start}.bx-identity-heading h2{font-size:16px}}
    `}</style>
  </section>;
}
