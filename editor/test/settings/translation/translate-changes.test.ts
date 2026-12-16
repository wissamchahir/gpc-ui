import assert from "node:assert/strict";
import { test } from "node:test";
import { translateChanges } from "../../../src/settings/translation/translate-changes.ts";

const TAKEN: ReadonlySet<string> = new Set();

test("translateChanges translates, excludes and clears hidden fields in one step", () => {
  const node = { menu: "M", items: [], grid: true, columns: 3 };
  assert.deepEqual(translateChanges("menu", node, { layout: "list", numbered: true }, TAKEN), {
    grid: undefined,
    paged: undefined,
    selector: undefined,
    carousel: undefined,
    numbered: true,
    columns: undefined,
  });
});

test("translateChanges leaves a kind without a spec to the translation", () => {
  assert.deepEqual(translateChanges("page", {}, { title: "One" }, TAKEN), { title: "One" });
});
