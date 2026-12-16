import assert from "node:assert/strict";
import { test } from "node:test";
import { moveEntry } from "../../../src/design-system/list-field/move-entry.ts";

test("an entry moves down past its neighbor", () => {
  assert.deepEqual(moveEntry(["a", "b", "c"], 0, 1), ["b", "a", "c"]);
});

test("an entry moves up past its neighbor", () => {
  assert.deepEqual(moveEntry(["a", "b", "c"], 2, -1), ["a", "c", "b"]);
});

test("the first entry cannot move up", () => {
  assert.equal(moveEntry(["a", "b"], 0, -1), null);
});

test("the last entry cannot move down", () => {
  assert.equal(moveEntry(["a", "b"], 1, 1), null);
});

test("moving leaves the original entries unchanged", () => {
  const entries = ["a", "b"];
  moveEntry(entries, 0, 1);
  assert.deepEqual(entries, ["a", "b"]);
});
