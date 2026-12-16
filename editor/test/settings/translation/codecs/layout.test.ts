import assert from "node:assert/strict";
import { test } from "node:test";
import { LAYOUT_CODEC } from "../../../../src/settings/translation/codecs/layout.ts";
import { edit, readEdited } from "../edit.ts";

const NODE = { menu: "Aim", items: [] };

test("a layout of list reads as no layout", () => {
  assert.deepEqual(LAYOUT_CODEC.read(NODE), {});
});

test("a boolean layout reads as its name", () => {
  assert.deepEqual(LAYOUT_CODEC.read({ ...NODE, carousel: true }), { layout: "carousel" });
});

test("setting a layout clears the other layouts", () => {
  assert.deepEqual(edit("menu", { ...NODE, grid: true }, { layout: "selector" }), {
    ...NODE,
    selector: true,
  });
});

test("setting the layout back to list clears them all", () => {
  assert.deepEqual(edit("menu", { ...NODE, paged: true }, { layout: undefined }), NODE);
});

test("a layout survives a round trip", () => {
  for (const layout of ["grid", "paged", "selector", "carousel"])
    assert.equal(readEdited("root", { items: [] }, { layout })["layout"], layout);
});

test("changing the layout clears the options of the old layout", () => {
  assert.deepEqual(edit("menu", { ...NODE, grid: true, columns: 3, gap: 2 }, { layout: "paged" }), {
    ...NODE,
    paged: true,
  });
});
