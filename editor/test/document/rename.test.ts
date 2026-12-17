import assert from "node:assert/strict";
import { test } from "node:test";
import { rename } from "../../src/document/rename.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE, SWITCH_PATH } from "../fixture.ts";

const BURST_FIRE = "Burst fire";
const RENAMED_FILE = rename(SAMPLE_FILE, SWITCH_PATH, BURST_FIRE);

test("rename sets the name of the component", () => {
  assert.equal(readAt(RENAMED_FILE, [...SWITCH_PATH, "switch"]), BURST_FIRE);
});

test("rename updates the setting identifier", () => {
  assert.equal(readAt(RENAMED_FILE, [...SWITCH_PATH, "id"]), "burst_fire");
});

test("rename updates the setting in the code", () => {
  assert.deepEqual(RENAMED_FILE?.["code"], ["if (setting[BURST_FIRE]) {", "}"]);
});

test("rename updates the setting in the status screen", () => {
  assert.equal(readAt(RENAMED_FILE, ["status", "parts", 0, "setting"]), "burst_fire");
});

test("rename keeps the identifier of a component that isn't a setting", () => {
  const renamed = rename(SAMPLE_FILE, ["menu", "items", 1], "Aim");
  assert.equal(readAt(renamed, ["menu", "items", 1, "menu"]), "Aim");
});
