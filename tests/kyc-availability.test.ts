import assert from "node:assert/strict";
import test from "node:test";
import { isKycWorkflowEnabled } from "../src/lib/kyc/availability";

test("KYC workflow is disabled unless explicitly enabled", () => {
  assert.equal(isKycWorkflowEnabled(undefined), false);
  assert.equal(isKycWorkflowEnabled(""), false);
  assert.equal(isKycWorkflowEnabled("false"), false);
  assert.equal(isKycWorkflowEnabled(" true "), true);
  assert.equal(isKycWorkflowEnabled("TRUE"), true);
});
