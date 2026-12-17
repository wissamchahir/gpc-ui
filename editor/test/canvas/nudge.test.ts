import assert from "node:assert/strict";
import { test } from "node:test";
import { findNudge } from "../../src/canvas/nudge.ts";

test("arrows move one pixel and Shift moves eight", () => {
  assert.deepEqual(findNudge({ key: "ArrowDown", shiftKey: false }), { x: 0, y: 1 });
  assert.deepEqual(findNudge({ key: "ArrowLeft", shiftKey: true }), { x: -8, y: 0 });
  assert.equal(findNudge({ key: "Tab", shiftKey: true }), null);
});
