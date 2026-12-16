import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { Zen } from "../../../../src/simulator/index.ts";
import { boot } from "../../../simulator/boot.ts";
import { open, tapButtons, captureFrame, readOutputsWhileHeld } from "../../zen-input.ts";
import { EVERY_KIND } from "../../sample-menus.ts";

const script = generatePreview(EVERY_KIND);

const startZen = () => boot(script);

const readSettings = (zen: Zen) => readOutputsWhileHeld(zen, "PS5_TRIANGLE", ["PS5_L3", "PS5_R3"]);

test("the cursor skips headers and info rows", () => {
  const zen = startZen();
  open(zen);
  tapButtons(zen, "PS5_UP", "PS5_CROSS", "PS5_CIRCLE");
  assert.equal(readSettings(zen)[0], 1, "the cursor started on the first row it can use");
  open(zen);
  tapButtons(zen, ...Array<string>(7).fill("PS5_DOWN"), "PS5_CROSS");
  assert.ok(
    zen.readScreenText().includes("Reset?"),
    "down past the bar, the range, the several row, the graph, the readings row and the calibrate button lands on the reset button, and its question shows",
  );
  tapButtons(zen, "PS5_CIRCLE", ...Array<string>(7).fill("PS5_UP"), "PS5_CROSS", "PS5_CIRCLE");
  assert.equal(
    readSettings(zen)[0],
    0,
    "up from the reset button went back to the delay row, then to rapid fire",
  );
});

test("a row waiting on a setting is dimmed and ignores presses until the setting is on", () => {
  const zen = startZen();
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_RIGHT", "PS5_RIGHT", "PS5_CIRCLE");
  assert.equal(readSettings(zen)[1], 60, "dimmed, so it stays");
  open(zen);
  tapButtons(zen, "PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_RIGHT", "PS5_CIRCLE");
  assert.deepEqual(readSettings(zen), [1, 70]);
});

test("the help line shows the reason while a row is dimmed and the help text when it is not", () => {
  const dimmed = startZen();
  open(dimmed);
  tapButtons(dimmed, "PS5_DOWN");
  const reason = captureFrame(dimmed);
  tapButtons(dimmed, "PS5_UP");
  assert.notDeepEqual(captureFrame(dimmed), reason);
});

test("info rows follow the variables of your code", () => {
  const zen = startZen();
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_DOWN");
  const before = captureFrame(zen);
  tapButtons(zen, "PS5_SQUARE");
  assert.notDeepEqual(captureFrame(zen), before);
});

const navigateToRow = (zen: Zen, downPressCount: number, ...buttons: readonly string[]) => {
  open(zen);
  tapButtons(zen, ...Array<string>(downPressCount).fill("PS5_DOWN"), ...buttons);
};

test("the several row and the readings row open their own screens, and back returns to the row", () => {
  const zen = startZen();
  navigateToRow(zen, 4, "PS5_CROSS");
  assert.ok(
    ["FIRE WITH", "Pistol", "SMG", "Rifle"].every((word) => zen.readScreenText().includes(word)),
  );
  tapButtons(zen, "PS5_CIRCLE");
  assert.ok(zen.readScreenText().includes("Fire with"), "back lands on the several row");
  tapButtons(zen, "PS5_DOWN", "PS5_CROSS");
  assert.ok(
    ["READINGS", "Ping now", "Close menu"].every((word) => zen.readScreenText().includes(word)),
  );
  tapButtons(zen, "PS5_CIRCLE");
  assert.ok(zen.readScreenText().includes("Readings"), "back lands on the readings row");
});

test("a close button closes the menu", () => {
  const zen = startZen();
  navigateToRow(zen, 8, "PS5_CROSS");
  assert.ok(!zen.oled.some((pixel) => pixel));
});

test("a row waiting on a setting needs the dimmed look", () => {
  const file = { ...EVERY_KIND, hidden: undefined };
  assert.throws(() => generatePreview(file), /only shows when "hidden" is dimmed or strike/);
});
