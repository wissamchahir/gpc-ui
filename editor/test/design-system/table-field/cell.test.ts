import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isVariableCell,
  readCell,
  writeCell,
} from "../../../src/design-system/table-field/cell.ts";

test("a missing cell reads as empty text", () => {
  assert.equal(readCell(undefined), "");
});

test("a number cell reads as text", () => {
  assert.equal(readCell(36), "36");
});

test("a variable cell reads as its name", () => {
  assert.equal(readCell({ value: "ak_ammo" }), "ak_ammo");
});

test("only an object is a variable cell", () => {
  assert.equal(isVariableCell({ value: "ak_ammo" }), true);
  assert.equal(isVariableCell("AK-47"), false);
  assert.equal(isVariableCell(undefined), false);
});

test("numeric text is written as a number", () => {
  assert.equal(writeCell("36", false), 36);
  assert.equal(writeCell("-1.5", false), -1.5);
});

test("other text is written as text", () => {
  assert.equal(writeCell("AK-47", false), "AK-47");
  assert.equal(writeCell("", false), "");
  assert.equal(writeCell("  ", false), "  ");
});

test("text written as a variable stays text", () => {
  assert.deepEqual(writeCell("36", true), { value: "36" });
});
