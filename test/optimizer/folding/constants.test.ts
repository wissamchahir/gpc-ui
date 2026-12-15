import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateBuiltin } from "../../../src/optimizer/folding/constants.ts";

test("folding abs and clamp gives what the Zen computes", () => {
  assert.equal(evaluateBuiltin("abs", [-2147483648]), -2147483648);
  assert.equal(evaluateBuiltin("clamp", [5, 10, 0]), 10);
  assert.equal(evaluateBuiltin("clamp", [15, 10, 0]), 0);
});
