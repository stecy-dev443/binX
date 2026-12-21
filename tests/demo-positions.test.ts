import test from "node:test";
import assert from "node:assert/strict";
import { deriveDemoPositions } from "../src/lib/trading/demo-positions";

test("keeps separate buys as separate positions", () => {
  const positions = deriveDemoPositions([
    { id: "buy-2", symbol: "BTCUSDT", side: "buy", quantity: "0.2", reference_price: "60000", created_at: "2026-12-19T10:02:00Z" },
    { id: "buy-1", symbol: "BTCUSDT", side: "buy", quantity: "0.1", reference_price: "59000", created_at: "2026-12-19T10:01:00Z" },
  ]);
  assert.deepEqual(positions.map(p => [p.id, p.quantity, p.entryPrice]), [
    ["buy-1", 0.1, 59000], ["buy-2", 0.2, 60000],
  ]);
});

test("sell fills reduce the oldest position first without merging remaining entries", () => {
  const positions = deriveDemoPositions([
    { id: "buy-a", symbol: "BTCUSDT", side: "buy", quantity: 1, reference_price: 100, created_at: "2026-12-19T10:00:00Z" },
    { id: "buy-b", symbol: "BTCUSDT", side: "buy", quantity: 2, reference_price: 120, created_at: "2026-12-19T10:01:00Z" },
    { id: "sell-a", symbol: "BTCUSDT", side: "sell", quantity: 1.5, reference_price: 130, created_at: "2026-12-19T10:02:00Z" },
  ]);
  assert.deepEqual(positions.map(p => [p.id, p.quantity, p.entryPrice]), [["buy-b", 1.5, 120]]);
});

test("does not let a sale in one market reduce another market", () => {
  const positions = deriveDemoPositions([
    { id: "btc", symbol: "BTCUSDT", side: "buy", quantity: 1, reference_price: 100, created_at: "2026-12-19T10:00:00Z" },
    { id: "eth", symbol: "ETHUSDT", side: "buy", quantity: 2, reference_price: 50, created_at: "2026-12-19T10:01:00Z" },
    { id: "sell-btc", symbol: "BTCUSDT", side: "sell", quantity: 1, reference_price: 110, created_at: "2026-12-19T10:02:00Z" },
  ]);
  assert.deepEqual(positions.map(p => p.id), ["eth"]);
});

test("ignores invalid fills and fully closed positions", () => {
  const positions = deriveDemoPositions([
    { id: "bad", symbol: "BTCUSDT", side: "buy", quantity: -1, reference_price: 100, created_at: "2026-12-19T10:00:00Z" },
    { id: "buy", symbol: "BTCUSDT", side: "buy", quantity: 1, reference_price: 100, created_at: "2026-12-19T10:01:00Z" },
    { id: "sell", symbol: "BTCUSDT", side: "sell", quantity: 1, reference_price: 110, created_at: "2026-12-19T10:02:00Z" },
  ]);
  assert.deepEqual(positions, []);
});
