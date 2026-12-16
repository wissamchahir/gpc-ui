import assert from "node:assert/strict";
import { test } from "node:test";
import { readAt, updateAt } from "../../src/document/path.ts";
import { SAMPLE_FILE } from "../fixture.ts";

const SWITCH_PATH = ["menu", "items", 0, "items", 0] as const;

test("readAt reads a nested item", () => {
  assert.deepEqual(readAt(SAMPLE_FILE, [...SWITCH_PATH, "id"]), "rapid_fire");
});

test("updateAt copies only the nodes along the path", () => {
  const next = updateAt(SAMPLE_FILE, [...SWITCH_PATH, "switch"], () => "Burst");
  assert.equal(readAt(next, [...SWITCH_PATH, "switch"]), "Burst");
  assert.equal(readAt(next, ["menu", "items", 1]), readAt(SAMPLE_FILE, ["menu", "items", 1]));
  assert.notEqual(readAt(next, ["menu", "items", 0]), readAt(SAMPLE_FILE, ["menu", "items", 0]));
});

test("updateAt returns the same node when nothing changes", () => {
  assert.equal(
    updateAt(SAMPLE_FILE, ["name"], (name) => name),
    SAMPLE_FILE,
  );
});

test("updateAt removes a list entry when the update returns undefined", () => {
  const next = updateAt(SAMPLE_FILE, ["menu", "items", 0], () => undefined);
  assert.equal(readAt(next, ["menu", "items", 0, "menu"]), "Aim assist");
});
