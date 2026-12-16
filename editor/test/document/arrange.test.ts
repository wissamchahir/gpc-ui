import assert from "node:assert/strict";
import { test } from "node:test";
import { duplicate, move, remove } from "../../src/document/arrange.ts";
import { collectIdentifiers } from "../../src/document/identifiers.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE, SWITCH_PATH } from "../fixture.ts";

const SUB_MENU_PATH = ["menu", "items", 1];

test("duplicate places the copy after the original", () => {
  const insertion = duplicate(SAMPLE_FILE, SUB_MENU_PATH);
  assert.deepEqual(insertion?.path, ["menu", "items", 2]);
});

test("duplicate gives the copy unique identifiers", () => {
  const identifiers = [...collectIdentifiers(duplicate(SAMPLE_FILE, SUB_MENU_PATH)?.file ?? {})];
  assert.equal(new Set(identifiers).size, identifiers.length);
});

test("duplicate renumbers the identifiers of the copy", () => {
  const identifiers = collectIdentifiers(duplicate(SAMPLE_FILE, SUB_MENU_PATH)?.file ?? {});
  assert.ok(identifiers.has("aim_assist_2"));
});

test("move reorders items within their list", () => {
  const insertion = move(SAMPLE_FILE, SWITCH_PATH, 1);
  assert.equal(readAt(insertion?.file, ["menu", "items", 0, "items", 1, "id"]), "rapid_fire");
});

test("move returns the new path of the item", () => {
  assert.deepEqual(move(SAMPLE_FILE, SWITCH_PATH, 1)?.path, ["menu", "items", 0, "items", 1]);
});

test("remove deletes the item", () => {
  const next = remove(SAMPLE_FILE, ["menu", "items", 0]);
  assert.equal(readAt(next, ["menu", "items", 0, "menu"]), "Aim assist");
});

test("remove fails when the result isn't a menu file", () => {
  assert.equal(remove(SAMPLE_FILE, ["menu"]), null);
});
