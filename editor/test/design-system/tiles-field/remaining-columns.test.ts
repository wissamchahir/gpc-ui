import assert from "node:assert/strict";
import { test } from "node:test";
import { countRemainingColumns } from "../../../src/design-system/tiles-field/remaining-columns.ts";

test("no tiles leave every column", () => {
  assert.equal(countRemainingColumns([], 3), 3);
});

test("tiles leave the columns left in the last row", () => {
  assert.equal(countRemainingColumns([1, 1], 3), 1);
  assert.equal(countRemainingColumns([1, 1, 1, 1], 3), 2);
});

test("a full row leaves a whole row", () => {
  assert.equal(countRemainingColumns([1, 1], 2), 2);
});

test("a span wider than the grid counts as a whole row", () => {
  assert.equal(countRemainingColumns([5], 2), 2);
});
