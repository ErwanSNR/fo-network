import assert from "node:assert/strict";
import { test } from "node:test";
import {
  makeTraceStep,
  traceVerificationLabel,
} from "@/features/network/trace-steps";

test("explicit Unverified status stays distinct from a missing status", () => {
  const unverifiedCore = makeTraceStep("CORE-002");
  assert.equal(unverifiedCore.verification, "Unverified");
  assert.equal(traceVerificationLabel(unverifiedCore.verification), "Unverified");

  const cableWithoutVerification = makeTraceStep("CBL-001");
  assert.equal(cableWithoutVerification.verification, null);
  assert.equal(traceVerificationLabel(cableWithoutVerification.verification), "Not recorded");
});

test("client and closure steps do not inherit another record's verification", () => {
  for (const id of ["CLT-001", "CLS-001"]) {
    const step = makeTraceStep(id);
    assert.equal(step.verification, null);
    assert.equal(traceVerificationLabel(step.verification), "Not recorded");
  }
});
