import assert from "node:assert/strict";
import { test } from "node:test";
import { FOLD_CODEC } from "../../../../src/settings/translation/codecs/fold.ts";
import { edit } from "../edit.ts";

const NODE = { header: "Combat" };

test("a missing fold reads as fixed", () => {
  assert.deepEqual(FOLD_CODEC.read(NODE), {});
});

test("false reads as open and true reads as folded", () => {
  assert.deepEqual(FOLD_CODEC.read({ ...NODE, fold: false }), { fold: "open" });
  assert.deepEqual(FOLD_CODEC.read({ ...NODE, fold: true }), { fold: "folded" });
});

test("open writes false and folded writes true", () => {
  assert.deepEqual(edit("header", NODE, { fold: "open" }), { ...NODE, fold: false });
  assert.deepEqual(edit("header", NODE, { fold: "folded" }), { ...NODE, fold: true });
});

test("fixed removes the fold", () => {
  assert.deepEqual(edit("header", { ...NODE, fold: false }, { fold: undefined }), NODE);
});
