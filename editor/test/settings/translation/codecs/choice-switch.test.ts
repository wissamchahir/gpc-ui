import assert from "node:assert/strict";
import { test } from "node:test";
import { createChoiceSwitchCodec } from "../../../../src/settings/translation/codecs/choice-switch.ts";
import { edit } from "../edit.ts";

const CODEC = createChoiceSwitchCodec("divider", "line");

test("the on value reads as on", () => {
  assert.deepEqual(CODEC.read({ divider: "line" }), { divider: true });
});

test("none and a missing key read as off", () => {
  assert.deepEqual(CODEC.read({ divider: "none" }), { divider: false });
  assert.deepEqual(CODEC.read({}), { divider: false });
});

test("on writes the on value", () => {
  assert.deepEqual(edit("status", {}, { divider: true }), { divider: "line" });
});

test("off removes the key", () => {
  assert.deepEqual(edit("status", { divider: "line" }, { divider: false }), {});
});
