import { timingSafeEqual } from "node:crypto";

type DarajaEnvironment = "sandbox" | "production";

type DarajaConfig = {
  environment: DarajaEnvironment;
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
};

type TokenResponse = { access_token?: string; expires_in?: string };

let tokenCache: { token: string; expiresAt: number; baseUrl: string } | null = null;

export function isValidDarajaCallbackToken(supplied: string | null, expected: string | undefined): boolean {
  if (!supplied || !expected) return false;
  const actualBytes = Buffer.from(supplied, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function canReconcileStkCallback(intent: {
  status: string;
  failureReason?: string | null;
  providerResultCode?: string | null;
}): boolean {
  if (intent.status === "submitted") return true;
  return intent.status === "failed"
    && intent.providerResultCode == null
    && Boolean(intent.failureReason?.startsWith("STK Push initiation failed"));
}

function callbackUrlMatchesToken(callbackUrl: string | undefined, token: string | undefined): boolean {
  if (!callbackUrl || !token) return false;
  try {
    const url = new URL(callbackUrl);
    return url.protocol === "https:" && url.searchParams.get("token") === token;
  } catch { return false; }
}

export function getDarajaReadiness(): "configured-not-probed" | "missing-credentials" | "invalid-environment" | "invalid-callback-url" | "live-disabled" {
  const environment = process.env.DARAJA_ENVIRONMENT ?? "sandbox";
  if (environment !== "sandbox" && environment !== "production") return "invalid-environment";
  if (environment === "production" && process.env.DARAJA_LIVE_ENABLED !== "true") return "live-disabled";
  const required = [
    process.env.DARAJA_CONSUMER_KEY,
    process.env.DARAJA_CONSUMER_SECRET,
    process.env.DARAJA_SHORTCODE,
    process.env.DARAJA_PASSKEY,
    process.env.DARAJA_CALLBACK_URL,
    process.env.DARAJA_CALLBACK_TOKEN
  ];
  if (!required.every(value => Boolean(value?.trim()))) return "missing-credentials";
  return callbackUrlMatchesToken(process.env.DARAJA_CALLBACK_URL, process.env.DARAJA_CALLBACK_TOKEN)
    ? "configured-not-probed"
    : "invalid-callback-url";
}

function getConfig(): DarajaConfig {
  const environment = (process.env.DARAJA_ENVIRONMENT ?? "sandbox") as DarajaEnvironment;
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("DARAJA_ENVIRONMENT must be sandbox or production.");
  }
  if (environment === "production" && process.env.DARAJA_LIVE_ENABLED !== "true") {
    throw new Error("Live Daraja transactions are disabled until explicit production approval is recorded.");
  }
  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;
  const callbackToken = process.env.DARAJA_CALLBACK_TOKEN;
  if (!consumerKey || !consumerSecret || !shortcode || !passkey || !callbackUrl || !callbackToken) {
    throw new Error("Daraja is not configured. Add the required server-side credentials and HTTPS callback URL.");
  }
  const callback = new URL(callbackUrl);
  if (callback.protocol !== "https:" || callback.hostname === "localhost" || callback.hostname === "127.0.0.1" || callback.searchParams.get("token") !== callbackToken) {
    throw new Error("Daraja callback URL must be a public HTTPS endpoint.");
  }
  return {
    environment,
    baseUrl: environment === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
    consumerKey,
    consumerSecret,
    shortcode,
    passkey,
    callbackUrl
  };
}

export function formatDarajaTimestamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + values.month + values.day + values.hour + values.minute + values.second;
}

export function buildStkPassword(shortcode: string, passkey: string, timestamp: string): string {
  return Buffer.from(shortcode + passkey + timestamp, "utf8").toString("base64");
}

async function getAccessToken(config: DarajaConfig): Promise<string> {
  if (tokenCache && tokenCache.baseUrl === config.baseUrl && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.token;
  }
  const credentials = Buffer.from(config.consumerKey + ":" + config.consumerSecret, "utf8").toString("base64");
  const response = await fetch(config.baseUrl + "/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: "Basic " + credentials },
    cache: "no-store",
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error("Daraja OAuth authentication failed.");
  const payload = await response.json() as TokenResponse;
  if (!payload.access_token) throw new Error("Daraja did not return an access token.");
  const reportedLifetime = Number(payload.expires_in ?? 3600);
  const lifetime = Number.isFinite(reportedLifetime) ? Math.max(60, reportedLifetime) : 3600;
  tokenCache = { token: payload.access_token, expiresAt: Date.now() + lifetime * 1000, baseUrl: config.baseUrl };
  return payload.access_token;
}

function validateStkInput(input: {
  phoneNumber: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}) {
  if (!/^254(?:7|1)\d{8}$/.test(input.phoneNumber)) {
    throw new Error("Phone number must use Kenyan international format, for example 2547XXXXXXXX.");
  }
  if (!Number.isSafeInteger(input.amountKes) || input.amountKes < 1) {
    throw new Error("M-Pesa STK amount must be a positive whole number of KES.");
  }
  if (!/^[A-Za-z0-9_-]{1,12}$/.test(input.accountReference)) {
    throw new Error("Account reference must be 1–12 letters, numbers, underscores or hyphens.");
  }
  if (!/^[A-Za-z0-9 ._-]{1,13}$/.test(input.transactionDesc)) {
    throw new Error("Transaction description must be 1–13 safe characters.");
  }
}

type StkPushResponse = {
  ResponseCode?: string | number;
  ResponseDescription?: string;
  MerchantRequestID?: string;
  CheckoutRequestID?: string;
  CustomerMessage?: string;
};

export class DarajaStkPushError extends Error {
  constructor(message: string, readonly outcome: "rejected" | "unknown") {
    super(message);
    this.name = "DarajaStkPushError";
  }
}

export function isDarajaStkPushOutcomeUnknown(error: unknown): boolean {
  return error instanceof DarajaStkPushError && error.outcome === "unknown";
}

export async function initiateStkPush(input: {
  phoneNumber: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}): Promise<{ merchantRequestId: string; checkoutRequestId: string; customerMessage: string }> {
  validateStkInput(input);
  const config = getConfig();
  const timestamp = formatDarajaTimestamp();
  const token = await getAccessToken(config);
  const payload = {
    BusinessShortCode: config.shortcode,
    Password: buildStkPassword(config.shortcode, config.passkey, timestamp),
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: input.amountKes,
    PartyA: input.phoneNumber,
    PartyB: config.shortcode,
    PhoneNumber: input.phoneNumber,
    CallBackURL: config.callbackUrl,
    AccountReference: input.accountReference,
    TransactionDesc: input.transactionDesc
  };
  let response: Response;
  try {
    response = await fetch(config.baseUrl + "/mpesa/stkpush/v1/processrequest", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000)
    });
  } catch {
    throw new DarajaStkPushError("Daraja STK request outcome is unknown.", "unknown");
  }

  let result: StkPushResponse;
  try {
    result = await response.json() as StkPushResponse;
  } catch {
    throw new DarajaStkPushError("Daraja response could not be read; request outcome is unknown.", "unknown");
  }

  const responseCode = result.ResponseCode === undefined ? undefined : String(result.ResponseCode);
  if (responseCode !== undefined && responseCode !== "0") {
    throw new DarajaStkPushError("Daraja explicitly rejected the STK Push request.", "rejected");
  }
  if (!response.ok || responseCode !== "0" || !result.MerchantRequestID || !result.CheckoutRequestID) {
    throw new DarajaStkPushError("Daraja response was incomplete; request outcome is unknown.", "unknown");
  }
  return {
    merchantRequestId: result.MerchantRequestID,
    checkoutRequestId: result.CheckoutRequestID,
    customerMessage: result.CustomerMessage ?? "STK Push request accepted; payment is still pending."
  };
}

export async function queryStkPush(checkoutRequestId: string): Promise<{
  responseCode: string | null;
  responseDescription: string | null;
  resultCode: string | null;
  resultDescription: string | null;
}> {
  if (!/^.{5,128}$/.test(checkoutRequestId)) throw new Error("Invalid CheckoutRequestID.");
  const config = getConfig();
  const timestamp = formatDarajaTimestamp();
  const token = await getAccessToken(config);
  const response = await fetch(config.baseUrl + "/mpesa/stkpushquery/v1/query", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: buildStkPassword(config.shortcode, config.passkey, timestamp),
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000)
  });
  const result = await response.json() as {
    ResponseCode?: string | number;
    ResponseDescription?: string;
    ResultCode?: string | number;
    ResultDesc?: string;
  };
  if (!response.ok) throw new Error("Daraja STK status query failed.");
  return {
    responseCode: result.ResponseCode === undefined ? null : String(result.ResponseCode),
    responseDescription: result.ResponseDescription ?? null,
    resultCode: result.ResultCode === undefined ? null : String(result.ResultCode),
    resultDescription: result.ResultDesc ?? null
  };
}
