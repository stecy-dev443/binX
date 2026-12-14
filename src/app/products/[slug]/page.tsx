import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, Clock3, ShieldCheck, Sparkles } from "lucide-react";
import { ExchangeFooter } from "@/components/exchange-nav";

type ProductInfo = {
  title: string;
  category: string;
  summary: string;
  status: "Coming soon" | "Preview";
  detail: string;
  capabilities: string[];
  nextHref: string;
  nextLabel: string;
};

const products: Record<string, ProductInfo> = {
  "buy-crypto": { title: "Buy Crypto", category: "Buy & sell", summary: "A clear starting point for acquiring digital assets through supported payment methods.", status: "Coming soon", detail: "BinX is preparing its buy-crypto experience. Payment partners, supported currencies, fees and regional availability will be published before this service opens.", capabilities: ["Supported payment methods and currencies", "Transparent quotes, fees and order review", "Regional eligibility and verification requirements"], nextHref: "/markets", nextLabel: "Explore markets" },
  "card-purchases": { title: "Credit / Debit Card", category: "Buy & sell", summary: "Card-based purchases with clear pricing and payment-provider disclosures.", status: "Coming soon", detail: "Card processing is not connected. No card details or payments are collected on this preview page.", capabilities: ["Payment-provider availability", "Fee and exchange-rate breakdown", "Order confirmation and receipts"], nextHref: "/products/buy-crypto", nextLabel: "Buy Crypto overview" },
  p2p: { title: "P2P Trading", category: "Buy & sell", summary: "A peer-to-peer marketplace concept for users to discover offers and payment methods.", status: "Coming soon", detail: "A safe P2P marketplace requires verified counterparties, escrow, dispute handling, fraud controls and supported payment rails. Those systems are not live in BinX.", capabilities: ["Advertiser profiles and offer filters", "Escrow and order-state tracking", "Disputes, appeals and payment-method controls"], nextHref: "/products/buy-crypto", nextLabel: "Buy Crypto overview" },
  "recurring-buy": { title: "Recurring Buy", category: "Buy & sell", summary: "A planned tool for scheduling repeat purchases at a cadence chosen by the user.", status: "Coming soon", detail: "Recurring purchases are not enabled. No schedules or orders can be created from this preview.", capabilities: ["Daily, weekly and monthly schedules", "Spend limits and pause controls", "Upcoming purchase and execution history"], nextHref: "/markets", nextLabel: "Explore markets" },
  "auto-invest": { title: "Auto-Invest", category: "Buy & sell", summary: "A planned portfolio automation workspace for recurring asset allocations.", status: "Coming soon", detail: "Automated investment execution is not connected. This page describes the planned product area only.", capabilities: ["Portfolio plans and allocation settings", "Schedule and amount controls", "Performance and contribution history"], nextHref: "/markets", nextLabel: "Explore markets" },
  "trading-bots": { title: "Trading Bots", category: "Trading tools", summary: "A future workspace for configuring and monitoring rule-based trading strategies.", status: "Coming soon", detail: "No BinX trading bot is running and no automated order execution is available.", capabilities: ["Strategy templates and configuration", "Risk limits and stop controls", "Bot status, orders and performance history"], nextHref: "/trade", nextLabel: "Open Spot preview" },
  "copy-trading": { title: "Copy Trading", category: "Trading tools", summary: "A planned strategy discovery and portfolio-following experience.", status: "Coming soon", detail: "Copy trading is not enabled. There are no verified lead traders, copied portfolios or live copy orders in this preview.", capabilities: ["Trader profiles and verified statistics", "Allocation and loss limits", "Copy status, fees and exit controls"], nextHref: "/trade", nextLabel: "Open Spot preview" },
  "coin-m-futures": { title: "COIN-M Futures", category: "Derivatives", summary: "A planned coin-margined derivatives workspace.", status: "Coming soon", detail: "COIN-M contracts, margin accounting and settlement are not implemented in BinX.", capabilities: ["Contract specifications and settlement assets", "Margin and collateral information", "Position, funding and risk monitoring"], nextHref: "/futures", nextLabel: "View USDⓈ-M preview" },
  options: { title: "Options", category: "Derivatives", summary: "A future options workspace for contract discovery and risk analysis.", status: "Coming soon", detail: "Options contracts, pricing, Greeks and execution are not enabled on BinX.", capabilities: ["Expiry and strike discovery", "Option-chain and Greeks display", "Payoff and risk visualisation"], nextHref: "/futures", nextLabel: "View Futures preview" },
  "futures-guide": { title: "Futures Guide", category: "Learn", summary: "Learn the building blocks of perpetual futures before using leveraged products.", status: "Preview", detail: "This learning area is being prepared. Futures trading can magnify losses, and leverage is not suitable for every user.", capabilities: ["Contract, mark-price and index-price concepts", "Funding, margin and liquidation basics", "Order types and position-risk controls"], nextHref: "/futures", nextLabel: "Open Futures preview" },
  "risk-disclosure": { title: "Derivatives Risk Disclosure", category: "Learn", summary: "Understand leverage, liquidation, funding and the risks of derivatives.", status: "Preview", detail: "This is an educational preview, not a substitute for the final legal risk disclosures that must be reviewed before any derivatives product launches.", capabilities: ["Leverage and margin risk", "Liquidation and volatility risk", "Funding, fees and operational risk"], nextHref: "/futures", nextLabel: "View Futures preview" },
  earn: { title: "Earn", category: "Grow", summary: "A product directory for future ways to put eligible digital assets to work.", status: "Coming soon", detail: "BinX Earn products are not available. No yield is being generated or promised through this preview.", capabilities: ["Product terms, lock-up and redemption details", "APR methodology and reward-asset disclosure", "Eligibility, risk and account history"], nextHref: "/assets", nextLabel: "View Assets" },
  "simple-earn": { title: "Simple Earn", category: "Grow", summary: "A planned overview of flexible and fixed-term earning products.", status: "Coming soon", detail: "Subscriptions, redemptions and reward accrual are not connected. No APR or yield is offered here.", capabilities: ["Flexible and fixed-term product comparison", "Subscription and redemption controls", "Reward history and product terms"], nextHref: "/products/earn", nextLabel: "Earn overview" },
  staking: { title: "Staking", category: "Grow", summary: "A future directory of supported on-chain staking opportunities.", status: "Coming soon", detail: "No staking deposits, validator delegation or on-chain reward accounting are enabled.", capabilities: ["Supported networks and validator details", "Unbonding periods and slashing risks", "Rewards and transaction history"], nextHref: "/products/earn", nextLabel: "Earn overview" },
  launchpool: { title: "Launchpool", category: "Grow", summary: "A future campaign hub for eligible token-launch participation.", status: "Coming soon", detail: "There are no active BinX Launchpool campaigns and no reward distribution is taking place.", capabilities: ["Campaign details and eligibility", "Subscription and reward calculations", "Campaign history and distribution records"], nextHref: "/rewards", nextLabel: "Visit Rewards Hub" },
  square: { title: "BinX Square", category: "Community", summary: "A planned community destination for market discussion, creator posts and discovery.", status: "Coming soon", detail: "Community publishing, feeds, moderation and live engagement are not yet enabled.", capabilities: ["Discover and following feeds", "Creator profiles and post interactions", "Moderation and reporting controls"], nextHref: "/markets", nextLabel: "Explore markets" },
  news: { title: "Crypto News", category: "Community", summary: "A planned stream of market and platform announcements with source attribution.", status: "Coming soon", detail: "The BinX news feed is not yet connected to a publishing source.", capabilities: ["Market and platform announcement categories", "Publisher and timestamp attribution", "Saved stories and topic filters"], nextHref: "/markets", nextLabel: "Explore markets" },
  academy: { title: "BinX Academy", category: "Learn", summary: "A learning library for digital assets, trading concepts and platform guides.", status: "Coming soon", detail: "Academy lessons and progress tracking are being prepared.", capabilities: ["Beginner-to-advanced learning paths", "Guides, explainers and glossaries", "Learning progress and knowledge checks"], nextHref: "/markets", nextLabel: "Explore markets" },
  live: { title: "BinX Live", category: "Community", summary: "A planned home for live market sessions, events and educational broadcasts.", status: "Coming soon", detail: "Live streaming and event participation are not enabled.", capabilities: ["Scheduled sessions and event pages", "Live video and moderated chat", "Replay library and creator profiles"], nextHref: "/products/academy", nextLabel: "Visit Academy" },
  updates: { title: "BinX Updates", category: "Community", summary: "Official platform notices, product releases and service-status announcements.", status: "Coming soon", detail: "A verified announcement feed will be added before public launch.", capabilities: ["Product release notes", "Service availability notices", "Security and maintenance announcements"], nextHref: "/dashboard", nextLabel: "Platform status" },
  launchpad: { title: "Launchpad", category: "Grow", summary: "A planned destination for token-launch project information and participation.", status: "Coming soon", detail: "No Launchpad projects, subscriptions or allocations are currently available.", capabilities: ["Project research and disclosures", "Eligibility and participation rules", "Allocation and distribution history"], nextHref: "/rewards", nextLabel: "Visit Rewards Hub" },
  institutional: { title: "VIP & Institutional", category: "Professional services", summary: "A future service area for professional traders, funds and institutional clients.", status: "Coming soon", detail: "Institutional onboarding, account tiers, OTC execution and custody services are not enabled.", capabilities: ["Institutional onboarding and due diligence", "Execution, liquidity and reporting services", "Dedicated account and support workflows"], nextHref: "/products/support", nextLabel: "Contact support" },
  pay: { title: "BinX Pay", category: "Payments", summary: "A planned digital-asset payment and transfer experience.", status: "Coming soon", detail: "Payments, merchant settlement and user-to-user transfers are not connected. Do not send funds to BinX.", capabilities: ["Payment requests and QR flows", "Recipient and transaction review", "Receipts, limits and payment history"], nextHref: "/assets", nextLabel: "View Assets" },
  api: { title: "BinX API", category: "Developers", summary: "A future developer portal for market data and account integrations.", status: "Coming soon", detail: "Public API documentation, credentials and private trading endpoints are not available yet.", capabilities: ["API documentation and examples", "Key management and scoped permissions", "Rate limits, status and changelog"], nextHref: "/markets", nextLabel: "Explore market data" },
  "trading-fees": { title: "Trading Fees", category: "Trading tools", summary: "A transparent schedule of maker, taker and product-specific fees.", status: "Coming soon", detail: "BinX has not published a customer fee schedule because live trading and execution are not enabled. No trading fee is charged by this preview.", capabilities: ["Spot and derivatives fee tiers", "Maker, taker and funding-related charges", "Discount eligibility and fee history"], nextHref: "/trade", nextLabel: "Open Spot preview" },
  "proof-of-reserves": { title: "Proof of Reserves", category: "Transparency", summary: "A planned transparency area for verifiable reserve and liability reporting.", status: "Coming soon", detail: "BinX has not published a proof-of-reserves attestation. No reserve or solvency claim is made on this preview.", capabilities: ["Independent attestation and publication dates", "Asset coverage and methodology", "Verification tools and historical reports"], nextHref: "/products/support", nextLabel: "Contact support" },
  support: { title: "Help Center", category: "Support", summary: "A central place for account, security and product support.", status: "Preview", detail: "Support workflows are being prepared. Never share passwords, one-time codes or private keys with anyone claiming to represent BinX.", capabilities: ["Account access and security guidance", "Product availability and troubleshooting", "Verified announcements and contact channels"], nextHref: "/dashboard", nextLabel: "Open account dashboard" }
};

export function generateStaticParams() {\n  return Object.keys(products).map((slug) => ({ slug }));\n}\n\nexport async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products[slug];
  return { title: product ? `${product.title} | BinX` : "Product | BinX", robots: { index: false, follow: false } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products[slug];
  if (!product) notFound();

  return <main className="exchange-page bx-product-page">
    <div className="exchange-container">
      <div className="page-breadcrumb"><Link href="/">BinX</Link><span>/</span>{product.category}<span>/</span>{product.title}</div>
      <section className="bx-product-hero">
        <div className="bx-product-kicker"><Sparkles size={14}/>{product.category}</div>
        <div className="bx-product-status"><Clock3 size={13}/>{product.status}</div>
        <h1>{product.title}</h1>
        <p className="bx-product-summary">{product.summary}</p>
        <p className="bx-product-detail">{product.detail}</p>
        <div className="bx-product-actions">
          <Link href={product.nextHref} className="primary-action">{product.nextLabel}<ArrowUpRight size={15}/></Link>
          <Link href="/products/support" className="outline-action">Help Center</Link>
        </div>
      </section>
      <section className="bx-product-capabilities">
        <div><div className="ex-eyebrow">PRODUCT OVERVIEW</div><h2>What this area is designed for</h2><p>BinX will publish product terms, eligibility and service availability before enabling any customer activity.</p></div>
        <div className="bx-product-capability-grid">{product.capabilities.map((item,index)=><article key={item}><span>0{index+1}</span><strong>{item}</strong></article>)}</div>
      </section>
      <div className="bx-product-notice"><ShieldCheck size={17}/><p>This is a product information preview. Features marked coming soon are not operational. No deposits, withdrawals, orders, payments, yield or rewards are processed here.</p></div>
      <Link href="/" className="bx-product-back"><ArrowLeft size={14}/> Back to BinX home</Link>
    </div>
    <ExchangeFooter/>
  </main>;
}
