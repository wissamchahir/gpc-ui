import assert from "node:assert/strict";
import { test } from "node:test";
import { readAt } from "../../src/document/path.ts";
import { setOptions } from "../../src/document/set-options.ts";
import { SAMPLE_FILE, SWITCH_PATH } from "../fixture.ts";

test("setOptions sets and removes several keys at once", () => {
  const file = setOptions(SAMPLE_FILE, SWITCH_PATH, { look: "toggle", id: undefined });
  assert.deepEqual(readAt(file, SWITCH_PATH), { switch: "Rapid fire", look: "toggle" });
});

test("setOptions keeps the position of a changed key", () => {
  const file = setOptions(SAMPLE_FILE, SWITCH_PATH, { switch: "Burst" });
  assert.deepEqual(Object.keys(readAt(file, SWITCH_PATH) as object), ["switch", "id"]);
});

test("setOptions returns the same file when nothing changes", () => {
  assert.equal(
    setOptions(SAMPLE_FILE, SWITCH_PATH, { id: "rapid_fire", look: undefined }),
    SAMPLE_FILE,
  );
});

test("setOptions changes the options of the script", () => {
  assert.equal(setOptions(SAMPLE_FILE, [], { controller: "xbox" })?.["controller"], "xbox");
});
