import assert from "node:assert/strict";
import { test } from "node:test";
import { ZEN_LIMITS } from "gpc-ui/simulator/budget.ts";
import { describeScriptSize } from "../../src/script/size.ts";

const SMALL = { bytecode: 312, variables: 10, stack: 18 };

test("the script meter shows space left and exact usage for each limit", () => {
  const size = describeScriptSize(SMALL);
  assert.equal(size.text, "65,207 bytes left");
  assert.equal(size.detail, "0% used");
  assert.equal(
    size.exact,
    "312 of 65,519 bytes used. 10 of 1,020 variable slots used. 18 of 1,024 stack slots used.",
  );
  assert.equal(size.isDanger, false);
});

test("the script meter warns from 90% of the limit", () => {
  const threshold = Math.ceil(ZEN_LIMITS.bytecode * 0.9);
  const below = describeScriptSize({ ...SMALL, bytecode: threshold - 1 });
  const at = describeScriptSize({ ...SMALL, bytecode: threshold });
  assert.equal(below.isDanger, false);
  assert.equal(at.isDanger, true);
  assert.equal(at.detail, "90% used");
});

test("one byte left is distinct from a full script", () => {
  const size = describeScriptSize({ ...SMALL, bytecode: ZEN_LIMITS.bytecode - 1 });
  assert.equal(size.text, "1 byte left");
  assert.equal(size.detail, "99% used");
  assert.equal(describeScriptSize(ZEN_LIMITS).text, "0 bytes left");
});

test("a full stack takes priority over a bytecode warning", () => {
  const size = describeScriptSize({ ...SMALL, bytecode: 60000, stack: ZEN_LIMITS.stack });
  assert.equal(size.text, "0 stack slots left");
  assert.equal(size.detail, "100% used");
  assert.equal(size.used, ZEN_LIMITS.stack);
  assert.equal(size.maximum, ZEN_LIMITS.stack);
  assert.equal(size.isDanger, true);
});
