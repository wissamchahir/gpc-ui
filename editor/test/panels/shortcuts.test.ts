import assert from "node:assert/strict";
import { test } from "node:test";
import { findPanelTarget, formatPanelHint } from "../../src/panels/shortcuts.ts";

test("findPanelTarget tells the two B shortcuts apart by the Option key", () => {
  assert.equal(findPanelTarget("KeyB", false), "components");
  assert.equal(findPanelTarget("KeyB", true), "settings");
});

test("findPanelTarget ignores keys without a panel", () => {
  assert.equal(findPanelTarget("KeyZ", false), null);
});

test("formatPanelHint shows the Option key first", () => {
  assert.equal(formatPanelHint("settings"), "⌥⌘B");
  assert.equal(formatPanelHint("every"), "⌘.");
});
