import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EVERY_PANEL_SHOWN,
  findHidden,
  isEveryPanelHidden,
  showPanel,
  toggleEveryPanel,
  togglePanel,
} from "../../src/panels/visibility.ts";

test("togglePanel hides a shown panel and shows it again", () => {
  const hidden = togglePanel(EVERY_PANEL_SHOWN, "script");
  assert.deepEqual([...findHidden(hidden)], ["script"]);
  assert.deepEqual([...findHidden(togglePanel(hidden, "script"))], []);
});

test("showPanel leaves a shown panel alone", () => {
  assert.equal(showPanel(EVERY_PANEL_SHOWN, "settings"), EVERY_PANEL_SHOWN);
});

test("toggleEveryPanel hides every panel and brings back the ones that were shown", () => {
  const chosen = togglePanel(EVERY_PANEL_SHOWN, "settings");
  const cleared = toggleEveryPanel(chosen);
  assert.equal(isEveryPanelHidden(cleared), true);
  assert.deepEqual([...findHidden(toggleEveryPanel(cleared))], ["settings"]);
});

test("toggleEveryPanel shows every panel after each was hidden by hand", () => {
  const hiddenByHand = ["components", "script", "settings"] as const;
  const allHidden = hiddenByHand.reduce(togglePanel, EVERY_PANEL_SHOWN);
  assert.deepEqual([...findHidden(toggleEveryPanel(allHidden))], []);
});

test("togglePanel after clearing shows only that panel", () => {
  const cleared = toggleEveryPanel(EVERY_PANEL_SHOWN);
  assert.deepEqual([...findHidden(togglePanel(cleared, "components"))].sort(), [
    "script",
    "settings",
  ]);
});
