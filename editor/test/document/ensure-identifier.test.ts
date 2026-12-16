import assert from "node:assert/strict";
import { test } from "node:test";
import { ensureIdentifier } from "../../src/document/ensure-identifier.ts";
import { readIdentifier } from "../../src/document/identifiers.ts";
import { DASHBOARD_PATH, MENU_PATH, REFERENCE_FILE } from "../reference-file.ts";

test("ensureIdentifier names the identifier after the item", () => {
  const file = ensureIdentifier(REFERENCE_FILE, DASHBOARD_PATH);
  assert.equal(file === null ? null : readIdentifier(file, DASHBOARD_PATH), "match_stats_2");
});

test("ensureIdentifier keeps an identifier that exists", () => {
  assert.equal(ensureIdentifier(REFERENCE_FILE, MENU_PATH), REFERENCE_FILE);
});

test("ensureIdentifier falls back to the kind when the name is empty", () => {
  const file = ensureIdentifier(REFERENCE_FILE, ["menu", "items", 4]);
  assert.equal(file === null ? null : readIdentifier(file, ["menu", "items", 4]), "profiles");
});
