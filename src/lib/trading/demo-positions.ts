export type DemoTrade = {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  quantity: string | number;
  reference_price: string | number;
  created_at: string;
};

export type DemoPosition = {
  id: string;
  symbol: string;
  quantity: number;
  entryPrice: number;
  openedAt: string;
};

/**
 * Reconstructs independent demo positions from oldest to newest fills.
 * Sell fills reduce the oldest open position for that symbol (FIFO); each
 * buy fill remains its own position instead of being averaged into one row.
 */
export function deriveDemoPositions(trades: DemoTrade[]): DemoPosition[] {
  const ordered = [...trades].sort((a, b) => {
    const time = Date.parse(a.created_at) - Date.parse(b.created_at);
    return time || a.id.localeCompare(b.id);
  });
  const positions: DemoPosition[] = [];

  for (const trade of ordered) {
    const quantity = Number(trade.quantity);
    const referencePrice = Number(trade.reference_price);
    if (!trade.id || !trade.symbol || !Number.isFinite(quantity) || quantity <= 0 ||
        !Number.isFinite(referencePrice) || referencePrice <= 0) continue;

    if (trade.side === "buy") {
      positions.push({
        id: trade.id,
        symbol: trade.symbol,
        quantity,
        entryPrice: referencePrice,
        openedAt: trade.created_at,
      });
      continue;
    }

    if (trade.side !== "sell") continue;
    let remaining = quantity;
    for (const position of positions) {
      if (position.symbol !== trade.symbol || position.quantity <= 0 || remaining <= 0) continue;
      const closed = Math.min(position.quantity, remaining);
      position.quantity -= closed;
      remaining -= closed;
    }
  }

  return positions.filter(position => position.quantity > 1e-10);
}

export type DemoPnlSummary = { realized: number; unrealized: number; total: number };

/** FIFO P&L for trades made in this demo account; seed inventory is excluded
 * because its historical cost basis was never recorded. */
export function calculateDemoPnl(
  trades: DemoTrade[],
  marketPrices: Record<string, number>,
): DemoPnlSummary {
  const ordered = [...trades].sort((a, b) => {
    const time = Date.parse(a.created_at) - Date.parse(b.created_at);
    return time || a.id.localeCompare(b.id);
  });
  const lots: Array<{ symbol: string; quantity: number; entry: number }> = [];
  let realized = 0;
  for (const trade of ordered) {
    const quantity = Number(trade.quantity);
    const price = Number(trade.reference_price);
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price <= 0) continue;
    if (trade.side === "buy") {
      lots.push({ symbol: trade.symbol, quantity, entry: price });
      continue;
    }
    let remaining = quantity;
    for (const lot of lots) {
      if (lot.symbol !== trade.symbol || lot.quantity <= 0 || remaining <= 0) continue;
      const closed = Math.min(lot.quantity, remaining);
      realized += (price - lot.entry) * closed;
      lot.quantity -= closed;
      remaining -= closed;
    }
  }
  const unrealized = lots.reduce((sum, lot) => {
    const mark = marketPrices[lot.symbol];
    return sum + (Number.isFinite(mark) && mark > 0 ? (mark - lot.entry) * lot.quantity : 0);
  }, 0);
  return { realized, unrealized, total: realized + unrealized };
}
