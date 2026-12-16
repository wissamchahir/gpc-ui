import assert from "node:assert/strict";
import { test } from "node:test";
import { createHomeAliasCodec } from "../../../../src/settings/translation/codecs/home-alias.ts";
import { edit } from "../edit.ts";

const CODEC = createHomeAliasCodec("afterPick");

test("main reads as home", () => {
  assert.deepEqual(CODEC.read({ afterPick: "main" }), { afterPick: "home" });
});

test("other values read as they are", () => {
  assert.deepEqual(CODEC.read({ afterPick: "close" }), { afterPick: "close" });
});

test("a missing value reads as missing", () => {
  assert.deepEqual(CODEC.read({}), {});
});

test("home writes home", () => {
  assert.deepEqual(edit("script", { afterPick: "main" }, { afterPick: "home" }), {
    afterPick: "home",
  });
});

test("the action then option reads main as home", () => {
  assert.deepEqual(edit("action", { action: "Go", id: "go", then: "main" }, { then: undefined }), {
    action: "Go",
    id: "go",
  });
});
