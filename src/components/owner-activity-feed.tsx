"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Activity = {
  id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  created_at: string;
  details: Record<string, unknown> | null;
};

export function OwnerActivityFeed({ events }: { events: Activity[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const router = useRouter();

  const filtered = useMemo(() => events.filter(event => {
    const matchesFilter = filter === "all" || event.action.toLowerCase().includes(filter);
    const haystack = [event.action, event.target_type, event.target_id, JSON.stringify(event.details ?? {})].join(" ").toLowerCase();
    return matchesFilter && haystack.includes(query.toLowerCase());
  }), [events, filter, query]);

  const visible = expanded ? filtered : filtered.slice(0, 8);

  return <section className="owner-activity">
    <div className="activity-toolbar">
      <div className="activity-filters" role="group" aria-label="Filter activity">
        {[["all", "All activity"], ["staff", "Staff"], ["kyc", "KYC"], ["deposit", "Deposits"], ["withdrawal", "Withdrawals"]].map(([value, label]) =>
          <button key={value} type="button" className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>
        )}
      </div>
      <div className="activity-tools">
        <input aria-label="Search activity" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search actions, IDs…" />
        <button type="button" onClick={() => router.refresh()}>↻ Refresh</button>
      </div>
    </div>
    {visible.length === 0 ? <div className="activity-empty">No activity matches this view. Try another filter or search term.</div> :
      <div className="activity-list">{visible.map(event => <article className="activity-row" key={event.id}>
        <span className="activity-icon">↗</span>
        <div className="activity-main"><strong>{event.action.replaceAll(".", " · ")}</strong><span>{event.target_type || "System event"}{event.target_id ? ` · ${event.target_id}` : ""}</span></div>
        <time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time>
      </article>)}</div>}
    {filtered.length > 8 && <button className="activity-more" type="button" onClick={() => setExpanded(value => !value)}>{expanded ? "Show fewer" : `Show all ${filtered.length} matching events`}</button>}
    <style jsx>{`
      .owner-activity{display:grid;gap:14px}.activity-toolbar{display:grid;gap:12px}
      .activity-filters,.activity-tools{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
      .activity-filters button,.activity-tools button,.activity-more{border:1px solid #35404a;background:#171e25;color:#bfc8d0;border-radius:7px;padding:9px 11px;font-size:11px;cursor:pointer}
      .activity-filters button.active{background:#342b17;border-color:#8b6b23;color:#f5cc58}
      .activity-tools input{flex:1;min-width:180px;height:38px;border:1px solid #35404a;border-radius:7px;background:#11171d;color:#edf0f2;padding:0 12px;font-size:11px}
      .activity-tools button:hover,.activity-more:hover{border-color:#c49a34;color:#f5cc58}
      .activity-list{border:1px solid #303b45;border-radius:12px;overflow:hidden}
      .activity-row{display:flex;align-items:center;gap:12px;padding:14px 15px;border-bottom:1px solid #27313a}
      .activity-row:last-child{border-bottom:0}.activity-icon{width:32px;height:32px;display:grid;place-items:center;border-radius:9px;background:#302817;color:#f0c34b;flex:none}
      .activity-main{display:grid;gap:4px;min-width:0;flex:1}.activity-main strong{font-size:12px;color:#e9edf0}.activity-main span{font-size:10px;color:#83909b;overflow-wrap:anywhere}
      time{font-size:10px;color:#89949f;text-align:right}.activity-empty{padding:28px 18px;border:1px dashed #39434c;border-radius:10px;color:#a5afb7;font-size:12px;text-align:center}
      .activity-more{justify-self:center;padding:10px 16px}
      @media(max-width:560px){.activity-row{align-items:flex-start;flex-wrap:wrap}.activity-row time{padding-left:44px;text-align:left;width:100%}.activity-tools{align-items:stretch}.activity-tools input{min-width:100%}}
    `}</style>
  </section>;
}
