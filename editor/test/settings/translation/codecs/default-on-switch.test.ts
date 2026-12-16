import assert from "node:assert/strict";
import { test } from "node:test";
import { createDefaultOnSwitchCodec } from "../../../../src/settings/translation/codecs/default-on-switch.ts";
import { edit, readEdited } from "../edit.ts";

const CODEC = createDefaultOnSwitchCodec("listEnds", "stop");

test("a missing key reads as on", () => {
  assert.deepEqual(CODEC.read({}), { listEnds: true });
});

test("the off value reads as off", () => {
  assert.deepEqual(CODEC.read({ listEnds: "stop" }), { listEnds: false });
});

test("any other value reads as on", () => {
  assert.deepEqual(CODEC.read({ listEnds: "wrap" }), { listEnds: true });
});

test("off writes the off value", () => {
  assert.deepEqual(edit("script", {}, { listEnds: false }), { listEnds: "stop" });
});

test("on removes the key", () => {
  assert.deepEqual(edit("script", { listEnds: "stop" }, { listEnds: true }), {});
});

test("on keeps a value that is not the off value", () => {
  assert.deepEqual(edit("script", { fastStep: 5 }, { fastStep: true }), { fastStep: 5 });
});

test("clearing resets to the default", () => {
  assert.deepEqual(edit("script", { listEnds: "stop" }, { listEnds: undefined }), {});
});

test("every default on option of the script survives a round trip", () => {
  const keys = ["title", "fastStep", "pageJump", "changedMark", "listEnds", "backAtHome"];
  for (const key of keys) assert.equal(readEdited("script", {}, { [key]: false })[key], false);
});

test("the table header is off when false", () => {
  assert.deepEqual(edit("table", { table: "T" }, { header: false }), { table: "T", header: false });
});
