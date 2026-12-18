import test from "node:test";
import assert from "node:assert/strict";
import { assertCurrencyCode, convertMinorUnits, formatMinorUnits, parseMinorUnits } from "../src/lib/finance/money";
import { assertBalancedJournal, availableMinorUnits, customerLiabilityBalance } from "../src/lib/finance/ledger";
import { buildStkPassword, DarajaStkPushError, formatDarajaTimestamp, isDarajaStkPushOutcomeUnknown, isValidDarajaCallbackToken } from "../src/lib/payments/daraja";

test("parses and formats integer minor units without floating point", () => {
  assert.equal(parseMinorUnits("123.45", 2), 12345n);
  assert.equal(formatMinorUnits(12345n, 2), "123.45");
  assert.equal(parseMinorUnits("500", 0), 500n);
  assert.throws(() => parseMinorUnits("1.001", 2));
  assert.throws(() => parseMinorUnits("-1.00", 2));
});

test("converts currency amounts using decimal rate arithmetic", () => {
  assert.equal(convertMinorUnits(100000n, "150", 2, 2), 15000000n);
  assert.equal(convertMinorUnits(1000n, "0.0065", 2, 2), 7n);
  assert.throws(() => convertMinorUnits(100n, "0", 2, 2));
});

test("validates currency codes", () => {
  assertCurrencyCode("KES");
  assert.throws(() => assertCurrencyCode("kes"));
  assert.throws(() => assertCurrencyCode("US"));
});

test("requires balanced journal lines independently per currency", () => {
  assertBalancedJournal([
    { currencyCode: "KES", debitMinor: 10000n, creditMinor: 0n },
    { currencyCode: "KES", debitMinor: 0n, creditMinor: 10000n },
    { currencyCode: "USD", debitMinor: 500n, creditMinor: 0n },
    { currencyCode: "USD", debitMinor: 0n, creditMinor: 500n }
  ]);
  assert.throws(() => assertBalancedJournal([
    { currencyCode: "KES", debitMinor: 10000n, creditMinor: 0n },
    { currencyCode: "KES", debitMinor: 0n, creditMinor: 9999n }
  ]));
  assert.throws(() => assertBalancedJournal([
    { currencyCode: "KES", debitMinor: 100n, creditMinor: 100n },
    { currencyCode: "KES", debitMinor: 0n, creditMinor: 0n }
  ]));
});

test("calculates customer liability and available balance after reservations", () => {
  const lines = [
    { currencyCode: "KES", debitMinor: 0n, creditMinor: 50000n },
    { currencyCode: "KES", debitMinor: 12000n, creditMinor: 0n },
    { currencyCode: "USD", debitMinor: 0n, creditMinor: 900n }
  ];
  assert.equal(customerLiabilityBalance(lines, "KES"), 38000n);
  assert.equal(availableMinorUnits(38000n, 8000n), 30000n);
  assert.throws(() => availableMinorUnits(100n, 101n));
});

test("formats Daraja timestamps in East Africa Time and builds the STK password", () => {
  const timestamp = formatDarajaTimestamp(new Date("2026-12-14T00:00:00.000Z"));
  assert.equal(timestamp, "20261214030000");
  assert.equal(buildStkPassword("174379", "pass", timestamp), Buffer.from("174379pass20261214030000").toString("base64"));
});

test("authenticates Daraja callbacks with a constant-time shared token check", () => {
  assert.equal(isValidDarajaCallbackToken("secret-token", "secret-token"), true);
  assert.equal(isValidDarajaCallbackToken("wrong-token", "secret-token"), false);
  assert.equal(isValidDarajaCallbackToken(null, "secret-token"), false);
  assert.equal(isValidDarajaCallbackToken("secret-token", undefined), false);
});

test("keeps an ambiguous Daraja STK outcome pending instead of falsely failing it", () => {
  assert.equal(isDarajaStkPushOutcomeUnknown(new DarajaStkPushError("timeout", "unknown")), true);
  assert.equal(isDarajaStkPushOutcomeUnknown(new DarajaStkPushError("rejected", "rejected")), false);
  assert.equal(isDarajaStkPushOutcomeUnknown(new Error("configuration missing")), false);
});
