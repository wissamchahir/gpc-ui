import assert from "node:assert/strict";
import { test } from "node:test";
import { readAt } from "../../src/document/path.ts";
import { setReference } from "../../src/document/set-reference.ts";
import { DASHBOARD_PATH, MENU_PATH, REFERENCE_FILE } from "../reference-file.ts";

const STATUS_PATH = ["status"];

const withStatus = { ...REFERENCE_FILE, status: {} };

test("setReference stores the identifier of the target", () => {
  const file = setReference(withStatus, STATUS_PATH, "dashboard", MENU_PATH);
  assert.equal(readAt(file, [...STATUS_PATH, "dashboard"]), "aim");
});

test("setReference gives the target an identifier when it has none", () => {
  const file = setReference(withStatus, STATUS_PATH, "dashboard", DASHBOARD_PATH);
  assert.equal(readAt(file, [...DASHBOARD_PATH, "id"]), "match_stats_2");
  assert.equal(readAt(file, [...STATUS_PATH, "dashboard"]), "match_stats_2");
});

test("setReference removes the key when the target is null", () => {
  const referenced = setReference(withStatus, STATUS_PATH, "dashboard", MENU_PATH);
  const file =
    referenced === null ? null : setReference(referenced, STATUS_PATH, "dashboard", null);
  assert.deepEqual(readAt(file, STATUS_PATH), {});
});

test("setReference fails when the target is missing", () => {
  assert.equal(setReference(withStatus, STATUS_PATH, "dashboard", ["menu", "items", 9]), null);
});
