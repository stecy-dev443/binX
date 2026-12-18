import test from "node:test";
import assert from "node:assert/strict";
import { assertCurrencyCode, convertMinorUnits, formatMinorUnits, parseMinorUnits } from "../src/lib/finance/money";
import { assertBalancedJournal, availableMinorUnits, customerLiabilityBalance } from "../src/lib/finance/ledger";
import { buildStkPassword, canReconcileStkCallback, DarajaStkPushError, formatDarajaTimestamp, getDarajaReadiness, initiateStkPush, isDarajaStkPushOutcomeUnknown, isValidDarajaCallbackToken, queryStkPush } from "../src/lib/payments/daraja";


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


test("only submitted or explicitly recoverable failed STK intents can process callbacks", () => {
  assert.equal(canReconcileStkCallback({ status: "submitted" }), true);
  assert.equal(canReconcileStkCallback({
    status: "failed",
    failureReason: "STK Push initiation failed",
    providerResultCode: null
  }), true);
  assert.equal(canReconcileStkCallback({
    status: "failed",
    failureReason: "STK Push initiation failed",
    providerResultCode: "1032"
  }), false);
  assert.equal(canReconcileStkCallback({
    status: "failed",
    failureReason: "Provider query confirmed cancellation",
    providerResultCode: "1032"
  }), false);
  assert.equal(canReconcileStkCallback({ status: "pending" }), false);
  assert.equal(canReconcileStkCallback({ status: "initiating" }), false);
  assert.equal(canReconcileStkCallback({ status: "reconciled" }), false);
});

test("reports Daraja readiness without exposing credentials", () => {
  const keys = [
    "DARAJA_ENVIRONMENT",
    "DARAJA_LIVE_ENABLED",
    "DARAJA_CONSUMER_KEY",
    "DARAJA_CONSUMER_SECRET",
    "DARAJA_SHORTCODE",
    "DARAJA_PASSKEY",
    "DARAJA_CALLBACK_URL",
    "DARAJA_CALLBACK_TOKEN"
  ];
  const previous = new Map(keys.map(key => [key, process.env[key]]));
  try {
    for (const key of keys) delete process.env[key];
    process.env.DARAJA_ENVIRONMENT = "sandbox";
    assert.equal(getDarajaReadiness(), "missing-credentials");

    process.env.DARAJA_CONSUMER_KEY = "test-key";
    process.env.DARAJA_CONSUMER_SECRET = "test-secret";
    process.env.DARAJA_SHORTCODE = "174379";
    process.env.DARAJA_PASSKEY = "test-passkey";
    process.env.DARAJA_CALLBACK_TOKEN = "test-callback-token";
    process.env.DARAJA_CALLBACK_URL = "https://example.com/api/webhooks/daraja?token=test-callback-token";
    assert.equal(getDarajaReadiness(), "configured-not-probed");

    process.env.DARAJA_CALLBACK_URL = "http://example.com/api/webhooks/daraja?token=test-callback-token";
    assert.equal(getDarajaReadiness(), "invalid-callback-url");

    process.env.DARAJA_ENVIRONMENT = "production";
    process.env.DARAJA_LIVE_ENABLED = "false";
    assert.equal(getDarajaReadiness(), "live-disabled");

    process.env.DARAJA_ENVIRONMENT = "invalid";
    assert.equal(getDarajaReadiness(), "invalid-environment");
  } finally {
    for (const key of keys) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("normalizes numeric Daraja response codes and preserves ambiguous outcomes", async () => {
  const keys = [
    "DARAJA_ENVIRONMENT",
    "DARAJA_LIVE_ENABLED",
    "DARAJA_CONSUMER_KEY",
    "DARAJA_CONSUMER_SECRET",
    "DARAJA_SHORTCODE",
    "DARAJA_PASSKEY",
    "DARAJA_CALLBACK_URL",
    "DARAJA_CALLBACK_TOKEN"
  ];
  const previous = new Map(keys.map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  try {
    process.env.DARAJA_ENVIRONMENT = "sandbox";
    process.env.DARAJA_LIVE_ENABLED = "false";
    process.env.DARAJA_CONSUMER_KEY = "test-key";
    process.env.DARAJA_CONSUMER_SECRET = "test-secret";
    process.env.DARAJA_SHORTCODE = "174379";
    process.env.DARAJA_PASSKEY = "test-passkey";
    process.env.DARAJA_CALLBACK_TOKEN = "test-callback-token";
    process.env.DARAJA_CALLBACK_URL = "https://example.com/api/webhooks/daraja?token=test-callback-token";

    const requestedUrls: string[] = [];
    globalThis.fetch = async (input) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.includes("/oauth/v1/generate")) {
        return new Response(JSON.stringify({ access_token: "unit-test-token", expires_in: "3600" }), { status: 200 });
      }
      if (url.includes("/mpesa/stkpush/v1/processrequest")) {
        return new Response(JSON.stringify({
          ResponseCode: 0,
          MerchantRequestID: "merchant-123",
          CheckoutRequestID: "checkout-123",
          CustomerMessage: "Accepted"
        }), { status: 200 });
      }
      throw new Error("Unexpected Daraja URL");
    };

    const result = await initiateStkPush({
      phoneNumber: "254712345678",
      amountKes: 500,
      accountReference: "BX1234567890",
      transactionDesc: "BinX Deposit"
    });
    assert.equal(result.merchantRequestId, "merchant-123");
    assert.equal(result.checkoutRequestId, "checkout-123");
    assert.equal(requestedUrls.length, 2);

    globalThis.fetch = async () => new Response(JSON.stringify({
      ResponseCode: 0,
      ResponseDescription: "Success",
      ResultCode: 0,
      ResultDesc: "The service request is processed successfully."
    }), { status: 200 });
    const status = await queryStkPush("checkout-123");
    assert.equal(status.responseCode, "0");
    assert.equal(status.resultCode, "0");

    globalThis.fetch = async () => new Response(JSON.stringify({ ResponseCode: "1" }), { status: 200 });
    await assert.rejects(
      initiateStkPush({
        phoneNumber: "254712345678",
        amountKes: 500,
        accountReference: "BX1234567890",
        transactionDesc: "BinX Deposit"
      }),
      error => error instanceof DarajaStkPushError && error.outcome === "rejected"
    );

    globalThis.fetch = async () => { throw new Error("socket reset"); };
    await assert.rejects(
      initiateStkPush({
        phoneNumber: "254712345678",
        amountKes: 500,
        accountReference: "BX1234567890",
        transactionDesc: "BinX Deposit"
      }),
      error => isDarajaStkPushOutcomeUnknown(error)
    );
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("rejects invalid STK input before any provider request", async () => {
  await assert.rejects(
    initiateStkPush({
      phoneNumber: "0712345678",
      amountKes: 500,
      accountReference: "BX1234567890",
      transactionDesc: "BinX Deposit"
    }),
    /Kenyan international format/
  );
});
