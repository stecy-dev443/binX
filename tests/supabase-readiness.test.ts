import assert from "node:assert/strict";
import test from "node:test";
import { getSupabaseReadiness } from "../src/lib/supabase/readiness";

test("reports missing public Supabase configuration", () => {
  assert.equal(getSupabaseReadiness({}), "not-configured");
  assert.equal(getSupabaseReadiness({ url: "https://example.supabase.co", anonKey: " " }), "not-configured");
});

test("does not report database readiness when the server credential is missing", () => {
  assert.equal(getSupabaseReadiness({
    url: "https://example.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: ""
  }), "missing-server-credential");
});

test("reports configured but unprobed only when all server configuration is present", () => {
  assert.equal(getSupabaseReadiness({
    url: "https://example.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: "server-only-key"
  }), "configured-not-probed");
});
