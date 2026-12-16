import assert from "node:assert/strict";
import { test } from "node:test";
import { getLargeStep } from "../../../src/design-system/number-field/large-step.ts";

test("the large step is ten steps", () => {
  assert.equal(getLargeStep(5), 50);
});
