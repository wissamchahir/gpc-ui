import assert from "node:assert/strict";
import { test } from "node:test";
import {
  describeSource,
  isSourceEmpty,
  readSource,
} from "../../../src/design-system/tiles-field/tile.ts";

const SETTINGS = [{ value: "anti_recoil", label: "Anti recoil" }];

test("a tile with a setting reads from a setting", () => {
  assert.equal(readSource({ setting: "anti_recoil" }), "setting");
});

test("a tile without a setting reads from a variable", () => {
  assert.equal(readSource({ value: "kill_count" }), "variable");
});

test("a variable tile describes its variable", () => {
  assert.equal(describeSource({ value: "kill_count" }, SETTINGS), "kill_count");
});

test("a setting tile describes the setting name and unit", () => {
  assert.equal(describeSource({ setting: "anti_recoil", unit: "%" }, SETTINGS), "Anti recoil %");
});

test("an empty tile describes itself as empty", () => {
  assert.equal(describeSource({}, SETTINGS), "Empty");
  assert.equal(isSourceEmpty({}), true);
  assert.equal(isSourceEmpty({ value: "kill_count" }), false);
});
