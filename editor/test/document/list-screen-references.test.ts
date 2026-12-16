import assert from "node:assert/strict";
import { test } from "node:test";
import { listScreenReferences } from "../../src/document/list-screen-references.ts";
import { REFERENCE_FILE } from "../reference-file.ts";

test("listScreenReferences lists screens with or without an identifier", () => {
  assert.deepEqual(
    listScreenReferences(REFERENCE_FILE).map((target) => target.identifier),
    [null, "aim", "match_stats", null],
  );
});

test("listScreenReferences keeps only the requested kind", () => {
  assert.deepEqual(listScreenReferences(REFERENCE_FILE, "dashboard"), [
    { path: ["menu", "items", 1], label: "Match stats", identifier: null },
    { path: ["menu", "items", 3], label: "Match stats", identifier: "match_stats" },
  ]);
});

test("listScreenReferences leaves out settings, headers and actions", () => {
  const labels = listScreenReferences(REFERENCE_FILE).map((target) => target.label);
  assert.equal(labels.includes("Rapid fire") || labels.includes("Extra"), false);
});
