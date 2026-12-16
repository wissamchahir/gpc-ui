import assert from "node:assert/strict";
import { test } from "node:test";
import { toIdentifier } from "../../../src/design-system/identifier-field/to-identifier.ts";

test("spaces and dashes become underscores", () => {
  assert.equal(toIdentifier("kill count-total"), "kill_count_total");
});

test("a run of separators becomes one underscore", () => {
  assert.equal(toIdentifier("kill  - count"), "kill_count");
});

test("other characters are removed", () => {
  assert.equal(toIdentifier("ammo!@#left°"), "ammoleft");
});

test("leading digits are removed", () => {
  assert.equal(toIdentifier("9lives"), "lives");
});

test("digits after the first character stay", () => {
  assert.equal(toIdentifier("slot_2"), "slot_2");
});

test("an identifier stays as it is", () => {
  assert.equal(toIdentifier("kill_count"), "kill_count");
});
