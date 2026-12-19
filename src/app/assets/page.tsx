import { ExchangeNav, ExchangeFooter } from "@/components/exchange-nav";
import { AssetsWorkspace } from "@/components/assets-workspace";

export const metadata = {
  title: "Assets | BinX",
  description: "Manage your BinX wallets, deposits, withdrawals and currency tools."
};

export default function AssetsPage() {
  return (
    <main className="exchange-page">
      <ExchangeNav />
      <div className="exchange-container">
        <div className="page-breadcrumb">BinX <span>/</span> Assets</div>
        <section className="page-intro">
          <div>
            <div className="ex-eyebrow">ASSET MANAGEMENT</div>
            <h1>Assets</h1>
            <p>Your wallets, funding activity and currency tools in one workspace.</p>
          </div>
          <span className="pill-disabled">DEVELOPMENT PREVIEW</span>
        </section>
        <AssetsWorkspace />
      </div>
      <ExchangeFooter />
    </main>
  );
}
