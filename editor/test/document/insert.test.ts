import assert from "node:assert/strict";
import { test } from "node:test";
import { insertItem, insertScreen } from "../../src/document/insert.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE } from "../fixture.ts";

const POINT = { container: ["menu", "items", 0, "items"], index: 1 };

test("insertItem places the item at the insertion point", () => {
  const insertion = insertItem(SAMPLE_FILE, "switch", POINT);
  assert.deepEqual(insertion?.path, ["menu", "items", 0, "items", 1]);
});

test("insertItem gives the item a unique identifier", () => {
  const insertion = insertItem(SAMPLE_FILE, "switch", POINT);
  assert.equal(readAt(insertion?.file, [...POINT.container, 1, "id"]), "switch");
});

test("insertItem appends when the index is missing", () => {
  const insertion = insertItem(SAMPLE_FILE, "header", { ...POINT, index: null });
  assert.deepEqual(insertion?.path, ["menu", "items", 0, "items", 2]);
});

test("insertItem adds the file requirements of the item", () => {
  const insertion = insertItem(SAMPLE_FILE, "profiles", POINT);
  assert.deepEqual(insertion?.file["profiles"], { count: 3 });
});

test("insertScreen adds the screen", () => {
  const insertion = insertScreen(SAMPLE_FILE, "splash");
  assert.deepEqual(insertion?.file["splash"], { seconds: 1.5, parts: [] });
});

test("insertScreen keeps a screen that exists", () => {
  const insertion = insertScreen(SAMPLE_FILE, "status");
  assert.equal(insertion?.file, SAMPLE_FILE);
});

test("every new screen starts with an empty canvas", () => {
  for (const key of ["splash", "welcome", "status", "screenSaver"] as const) {
    const insertion = insertScreen({ menu: {} }, key);
    assert.deepEqual(readAt(insertion?.file, [key, "parts"]), []);
  }
});
