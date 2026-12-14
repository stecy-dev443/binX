import Link from "next/link";
import { Gift, ArrowUpRight, ShieldCheck, Ticket, Trophy, GraduationCap, Users, CircleHelp, ChevronRight, Sparkles, Clock3 } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";

export const metadata = { title: "Rewards Hub | BinX", description: "BinX rewards, campaigns and vouchers." };

const rewardAreas = [
  { icon: GraduationCap, title: "Learn & earn", description: "Build your crypto knowledge through guided learning activities.", status: "Not launched" },
  { icon: Users, title: "Invite friends", description: "Referral campaigns will be published with clear eligibility and terms.", status: "Not launched" },
  { icon: Trophy, title: "Trading challenges", description: "Eligible trading campaigns will appear after the spot engine is operational.", status: "Not launched" }
];

export default function RewardsPage() {
  return <main className="exchange-page bx-rewards-page"><ExchangeNav/><div className="exchange-container">
    <div className="page-breadcrumb">BinX <span>/</span> Rewards Hub</div>
    <section className="bx-rewards-layout">
      <aside className="bx-rewards-sidebar">
        <div className="bx-rewards-sidebar-title"><Gift size={19}/><strong>Rewards Hub</strong></div>
        <a className="active" href="#overview"><Sparkles size={15}/> Overview</a>
        <a href="#tasks"><Trophy size={15}/> Task Center</a>
        <a href="#vouchers"><Ticket size={15}/> My Vouchers</a>
        <div className="bx-rewards-sidebar-help"><CircleHelp size={16}/><strong>Need help?</strong><p>Reward terms and eligibility will be published with each campaign.</p><Link href="/dashboard">Visit support <ArrowUpRight size={13}/></Link></div>
      </aside>
      <div className="bx-rewards-content">
        <section className="bx-rewards-heading" id="overview">
          <div><div className="ex-eyebrow">DISCOVER · COMPLETE · REDEEM</div><h1>Rewards Hub</h1><p>Your destination for campaigns, tasks, points and reward vouchers.</p></div>
          <div className="bx-rewards-user"><span className="bx-rewards-avatar">B</span><div><strong>Welcome to BinX</strong><small>Sign in to access account features</small></div><Link href="/auth">Log in <ArrowUpRight size={13}/></Link></div>
        </section>
        <section className="bx-rewards-banner">
          <div className="bx-rewards-banner-copy"><span className="bx-rewards-banner-kicker"><Sparkles size={13}/> BINX REWARDS</span><h2>Good things are<br/>on the way.</h2><p>We&apos;re preparing the first BinX reward campaigns. Check back for verified tasks, clear reward terms and eligible vouchers.</p><Link href="/markets">Explore markets <ArrowUpRight size={14}/></Link></div>
          <div className="bx-rewards-art" aria-hidden="true"><div className="bx-rewards-orbit orbit-a"/><div className="bx-rewards-orbit orbit-b"/><div className="bx-rewards-gift"><Gift size={62}/></div><span className="bx-rewards-spark spark-a">✦</span><span className="bx-rewards-spark spark-b">✧</span></div>
        </section>
        <section className="bx-rewards-status-grid">
          <article><span>Campaign availability</span><strong>Not launched</strong><small><Clock3 size={12}/> Awaiting first campaign</small></article>
          <article><span>Reward points</span><strong>Not active</strong><small>Points are not being issued</small></article>
          <article><span>Vouchers</span><strong>None issued</strong><small>Vouchers appear after verified awards</small></article>
        </section>
        <section className="bx-rewards-section" id="tasks">
          <div className="bx-rewards-section-head"><div><div className="ex-eyebrow">TASK CENTER</div><h2>Ways to participate</h2><p>Campaign types that will be introduced as BinX services become available.</p></div><span className="bx-rewards-muted-tag">0 active campaigns</span></div>
          <div className="bx-reward-area-grid">{rewardAreas.map(area=>{const Icon=area.icon;return <article key={area.title}><span className="bx-reward-area-icon"><Icon size={19}/></span><span className="bx-reward-area-status">{area.status}</span><h3>{area.title}</h3><p>{area.description}</p><span className="bx-reward-area-link">Campaigns unavailable <ChevronRight size={13}/></span></article>})}</div>
        </section>
        <section className="bx-vouchers-section" id="vouchers"><div className="bx-rewards-section-head"><div><div className="ex-eyebrow">MY VOUCHERS</div><h2>Reward vouchers</h2><p>Vouchers awarded to your account will be listed here.</p></div><Ticket size={22}/></div><div className="bx-vouchers-empty"><Ticket size={27}/><strong>No vouchers yet</strong><p>There are no issued vouchers to display. BinX will show vouchers here after a campaign is launched and an eligible reward is verified.</p><Link href="/auth">Sign in to your account <ArrowUpRight size={13}/></Link></div></section>
        <div className="notice-strip"><ShieldCheck size={17}/><p>Campaigns may have eligibility requirements, regional restrictions, expiry dates and published terms. Rewards are not guaranteed and are not investment returns.</p></div>
      </div>
    </section>
  </div><ExchangeFooter/></main>;
}
