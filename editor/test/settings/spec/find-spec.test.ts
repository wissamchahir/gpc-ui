import assert from "node:assert/strict";
import { test } from "node:test";
import { findSpec } from "../../../src/settings/spec/find-spec.ts";

test("findSpec returns the spec of a kind", () => {
  assert.equal(findSpec("switch")?.label, "Switch");
});

test("findSpec labels the script kind Script", () => {
  assert.equal(findSpec("script")?.label, "Script");
});

test("findSpec returns null for an unknown kind", () => {
  assert.equal(findSpec("unknown"), null);
});
