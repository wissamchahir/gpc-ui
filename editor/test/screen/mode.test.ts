import assert from "node:assert/strict";
import { test } from "node:test";
import { findModeByKey } from "../../src/screen/mode.ts";

test("findModeByKey maps V to select and P to play", () => {
  assert.equal(findModeByKey("v"), "select");
  assert.equal(findModeByKey("P"), "play");
});

test("findModeByKey ignores other keys", () => {
  assert.equal(findModeByKey("x"), null);
  assert.equal(findModeByKey("Enter"), null);
});
