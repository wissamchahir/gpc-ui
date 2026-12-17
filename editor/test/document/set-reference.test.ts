import assert from "node:assert/strict";
import { test } from "node:test";
import { readAt } from "../../src/document/path.ts";
import { setReference } from "../../src/document/set-reference.ts";
import { DASHBOARD_PATH, MENU_PATH, REFERENCE_FILE } from "../reference-file.ts";

const PROFILES_PATH = ["menu", "items", 4];

test("setReference stores the identifier of the target", () => {
  const file = setReference(REFERENCE_FILE, PROFILES_PATH, "edit", MENU_PATH);
  assert.equal(readAt(file, [...PROFILES_PATH, "edit"]), "aim");
});

test("setReference gives the target an identifier when it has none", () => {
  const file = setReference(REFERENCE_FILE, PROFILES_PATH, "edit", DASHBOARD_PATH);
  assert.equal(readAt(file, [...DASHBOARD_PATH, "id"]), "match_stats_2");
  assert.equal(readAt(file, [...PROFILES_PATH, "edit"]), "match_stats_2");
});

test("setReference removes the key when the target is null", () => {
  const referenced = setReference(REFERENCE_FILE, PROFILES_PATH, "edit", MENU_PATH);
  const file = referenced === null ? null : setReference(referenced, PROFILES_PATH, "edit", null);
  assert.deepEqual(readAt(file, PROFILES_PATH), { profiles: "Profiles" });
});

test("setReference fails when the target is missing", () => {
  assert.equal(setReference(REFERENCE_FILE, PROFILES_PATH, "edit", ["menu", "items", 9]), null);
});
