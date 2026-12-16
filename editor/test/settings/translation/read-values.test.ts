import assert from "node:assert/strict";
import { test } from "node:test";
import { readValues } from "../../../src/settings/translation/read-values.ts";

test("readValues copies the keys of a kind without translation", () => {
  const node = { number: "Strength", id: "strength", minimum: 0, maximum: 10 };
  assert.deepEqual(readValues("number", node), node);
});

test("readValues replaces the file keys of a translation with the spec key", () => {
  assert.deepEqual(readValues("menu", { menu: "Aim", items: [], grid: true, columns: 0 }), {
    menu: "Aim",
    items: [],
    layout: "grid",
  });
});

test("readValues reads the script options in the vocabulary of the spec", () => {
  assert.deepEqual(readValues("script", { name: "Pro", listEnds: "stop", afterPick: "main" }), {
    name: "Pro",
    title: true,
    fastStep: true,
    pageJump: true,
    closeAfterSaves: true,
    changedMark: true,
    listEnds: false,
    backAtHome: true,
    afterPick: "home",
  });
});
