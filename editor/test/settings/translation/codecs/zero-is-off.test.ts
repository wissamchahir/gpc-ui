import assert from "node:assert/strict";
import { test } from "node:test";
import { createZeroIsOffCodec } from "../../../../src/settings/translation/codecs/zero-is-off.ts";
import { edit } from "../edit.ts";

const CODEC = createZeroIsOffCodec("closeAfter");

test("zero reads as empty", () => {
  assert.deepEqual(CODEC.read({ closeAfter: 0 }), {});
});

test("a number reads as it is", () => {
  assert.deepEqual(CODEC.read({ closeAfter: 30 }), { closeAfter: 30 });
});

test("zero removes the key", () => {
  assert.deepEqual(edit("script", { closeAfter: 30 }, { closeAfter: 0 }), {});
});

test("a number is stored", () => {
  assert.deepEqual(edit("script", {}, { closeAfter: 30 }), { closeAfter: 30 });
});

test("zero columns means as many as fit", () => {
  assert.deepEqual(edit("menu", { menu: "M", grid: true, columns: 3 }, { columns: 0 }), {
    menu: "M",
    grid: true,
  });
});

test("zero seconds of the welcome removes the key", () => {
  assert.deepEqual(edit("welcome", { lines: ["a"], seconds: 5 }, { seconds: 0 }), {
    lines: ["a"],
  });
});
