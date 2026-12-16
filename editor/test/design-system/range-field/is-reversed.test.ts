import assert from "node:assert/strict";
import { test } from "node:test";
import { isReversed } from "../../../src/design-system/range-field/is-reversed.ts";

test("a lower first value is in order", () => {
  assert.equal(isReversed([0, 100]), false);
});

test("an equal pair is reversed", () => {
  assert.equal(isReversed([10, 10]), true);
});

test("a higher first value is reversed", () => {
  assert.equal(isReversed([100, 10]), true);
});

test("a pair with a missing value is not reversed", () => {
  assert.equal(isReversed([null, 10]), false);
  assert.equal(isReversed([10, null]), false);
});
