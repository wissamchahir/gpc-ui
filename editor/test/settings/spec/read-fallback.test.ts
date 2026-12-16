import assert from "node:assert/strict";
import { test } from "node:test";
import { readFallback } from "../../../src/settings/spec/read-fallback.ts";
import { findSpec } from "../../../src/settings/spec/find-spec.ts";

const FIELDS = (findSpec("number")?.sections ?? []).flatMap((section) => section.fields);

test("readFallback returns the fallback of a choice", () => {
  assert.equal(readFallback(FIELDS, "edit"), "buttons");
});

test("readFallback returns false for a switch", () => {
  assert.equal(readFallback(FIELDS, "bar"), false);
});

test("readFallback returns undefined for an unknown key", () => {
  assert.equal(readFallback(FIELDS, "unknown"), undefined);
});
