import Link from "next/link";
import { Gift, ArrowUpRight, CircleHelp, ShieldCheck } from "lucide-react";
import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";

export const metadata = { title: "Rewards Hub | BinX", description: "BinX rewards, campaigns and vouchers." };

export default function RewardsPage() {
  return <main className="exchange-page"><ExchangeNav/><div className="exchange-container">
    <div className="page-breadcrumb">BinX <span>/</span> Rewards Hub</div>
    <section className="page-intro"><div><div className="ex-eyebrow">BINX REWARDS</div><h1>Rewards Hub</h1><p>Discover campaigns, complete eligible tasks and view reward vouchers in one place.</p></div><Link className="outline-action" href="/dashboard">My account <ArrowUpRight size={15}/></Link></section>
    <section className="bx-rewards-hero"><div className="bx-rewards-icon"><Gift size={28}/></div><div><span className="ex-eyebrow">YOUR REWARDS DESTINATION</span><h2>Good things start here.</h2><p>When BinX campaigns become available, eligible tasks and reward details will appear here.</p></div></section>
    <div className="bx-rewards-grid"><article><span>01</span><h3>Explore tasks</h3><p>Find account, learning and campaign activities as they are launched.</p></article><article><span>02</span><h3>Earn points</h3><p>Points will be recorded only for verified, eligible activities.</p></article><article><span>03</span><h3>Redeem rewards</h3><p>Review reward terms and available vouchers before redeeming.</p></article></div>
    <section className="bx-rewards-empty"><Gift size={22}/><div><strong>No active campaigns yet</strong><p>BinX has not configured a live rewards campaign. No points or vouchers are being represented as available.</p></div></section>
    <div className="notice-strip"><ShieldCheck size={17}/><p>Campaigns and rewards may be subject to eligibility, regional availability and published terms. Rewards are not a promise of investment returns.</p></div>
  </div><ExchangeFooter/></main>;
}
