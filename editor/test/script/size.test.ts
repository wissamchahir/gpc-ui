import assert from "node:assert/strict";
import { test } from "node:test";
import { ZEN_LIMITS } from "gpc-ui/simulator/budget.ts";
import { describeScriptSize } from "../../src/script/size.ts";

test("describeScriptSize shows kilobytes, percent and exact bytes", () => {
  const size = describeScriptSize(312);
  assert.equal(size.text, "0.3 KB");
  assert.equal(size.percent, "0%");
  assert.equal(size.exact, `312 of ${ZEN_LIMITS.bytecode.toLocaleString("en-US")} bytes`);
  assert.equal(size.isDanger, false);
});

test("describeScriptSize turns to danger from 90% of the limit", () => {
  const below = describeScriptSize(Math.floor(ZEN_LIMITS.bytecode * 0.89));
  const at = describeScriptSize(Math.ceil(ZEN_LIMITS.bytecode * 0.9));
  assert.equal(below.isDanger, false);
  assert.equal(at.isDanger, true);
  assert.equal(at.percent, "90%");
});

test("describeScriptSize keeps the meter value within the limit", () => {
  const size = describeScriptSize(ZEN_LIMITS.bytecode + 100);
  assert.equal(size.bytes, ZEN_LIMITS.bytecode);
  assert.equal(size.percent, "100%");
  assert.equal(size.isDanger, true);
});
