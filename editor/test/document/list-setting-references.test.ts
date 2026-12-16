import assert from "node:assert/strict";
import { test } from "node:test";
import { listSettingReferences } from "../../src/document/list-setting-references.ts";
import { REFERENCE_FILE } from "../reference-file.ts";

test("listSettingReferences lists the settings that have an identifier", () => {
  assert.deepEqual(listSettingReferences(REFERENCE_FILE), [
    { value: "rapid_fire", label: "Rapid fire" },
    { value: "strength", label: "Strength" },
  ]);
});
