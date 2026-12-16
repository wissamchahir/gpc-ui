import assert from "node:assert/strict";
import { test } from "node:test";
import { applyRule, readRule } from "../../../../src/settings/fields/visibility/rule.ts";
import { WAITING_FOR_SETTING } from "../../../../src/settings/fields/visibility/visibility.ts";

test("applies a setting rule to the waiting state", () => {
  assert.deepEqual(applyRule("settingOn", { kind: "always" }), WAITING_FOR_SETTING);
});

test("keeps the chosen setting when the rule flips", () => {
  const flipped = applyRule("settingOff", {
    kind: "setting",
    setting: "a",
    isOn: true,
    hint: "Hint",
  });
  assert.deepEqual(flipped, { kind: "setting", setting: "a", isOn: false, hint: "" });
  assert.equal(readRule(flipped), "settingOff");
});

test("reads a controller rule", () => {
  assert.equal(readRule(applyRule("ps5", { kind: "always" })), "ps5");
});
