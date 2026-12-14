#!/usr/bin/env node
// Reports configuration presence only. Never prints secret values.
const required = [
  ["NEXT_PUBLIC_SUPABASE_URL", "Supabase project URL"],
  ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Supabase publishable key"],
  ["SUPABASE_SERVICE_ROLE_KEY", "Supabase server-side secret key"]
];
const daraja = [
  ["DARAJA_CONSUMER_KEY", "Daraja sandbox consumer key"],
  ["DARAJA_CONSUMER_SECRET", "Daraja sandbox consumer secret"],
  ["DARAJA_SHORTCODE", "Daraja sandbox shortcode"],
  ["DARAJA_PASSKEY", "Daraja sandbox passkey"],
  ["DARAJA_CALLBACK_URL", "Public HTTPS Daraja callback URL"]
];
const missing = (items) => items.filter(([key]) => !process.env[key]?.trim());
const baseMissing = missing(required);
const darajaConfigured = process.env.DARAJA_ENVIRONMENT === "sandbox" &&
  process.env.DARAJA_LIVE_ENABLED !== "true" && missing(daraja).length === 0;
console.log("BinX environment configuration check");
console.log("-------------------------------------");
for (const [key, label] of required) {
  console.log(`${process.env[key]?.trim() ? "OK" : "MISSING"}  ${key} — ${label}`);
}
console.log("");
for (const [key, label] of daraja) {
  console.log(`${process.env[key]?.trim() ? "OK" : "MISSING"}  ${key} — ${label}`);
}
console.log("");
console.log(`Daraja sandbox: ${darajaConfigured ? "configured (not provider-tested)" : "not ready"}`);
console.log(`Trading enabled: ${process.env.BINX_TRADING_ENABLED === "true" ? "requested; release gates still apply" : "disabled"}`);
console.log(`Crypto deposits enabled: ${process.env.BINX_CRYPTO_DEPOSITS_ENABLED === "true" ? "requested; release gates still apply" : "disabled"}`);
console.log(`Crypto withdrawals enabled: ${process.env.BINX_CRYPTO_WITHDRAWALS_ENABLED === "true" ? "requested; release gates still apply" : "disabled"}`);
if (baseMissing.length) {
  console.error("\nMissing required base configuration. Add values to .env.local or Vercel encrypted environment settings.");
  process.exitCode = 1;
} else {
  console.log("\nBase configuration is present. This check does not validate credentials or provider connectivity.");
}
