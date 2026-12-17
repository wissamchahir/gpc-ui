import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { boot } from "../../simulator/boot.ts";
import { CIRCLE, CROSS, checkFrames } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";
import { open } from "../zen-input.ts";

const PARTS = [{ kind: "value", source: "setting", setting: "rapid_fire", x: 100, y: 30 }];
const STATUS = { parts: PARTS, sleepAfter: 1 };
const buildFile = (status: unknown) => buildMenuFile("Probe", [RAPID_FIRE], { status });

test("the optimized status shows the same value after a menu change", () => {
  checkFrames(buildFile(STATUS), [CROSS, CIRCLE, 20, 1000]);
});

test("status refreshes on return from the menu and sleeps until the next visit", () => {
  const zen = boot(generatePreview(buildFile(STATUS)));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["OFF"]);
  zen.run(990);
  assert.equal(zen.oled.some(Boolean), false);
  zen.tap(CROSS);
  assert.equal(zen.oled.some(Boolean), false);
  open(zen);
  zen.tap(CROSS);
  zen.tap(CIRCLE);
  assert.deepEqual(zen.readScreenText(), ["ON"]);
  assert.deepEqual(zen.warnings, []);
});

test("a button wakes status without opening the menu", () => {
  const zen = boot(generatePreview(buildFile({ ...STATUS, wakeOn: "button" })));
  zen.run(1000);
  assert.equal(zen.oled.some(Boolean), false);
  zen.tap(CROSS);
  assert.deepEqual(zen.readScreenText(), ["OFF"]);
  zen.run(1000);
  assert.equal(zen.oled.some(Boolean), false);
});

test("zero keeps status awake across the default timeout", () => {
  const zen = boot(generatePreview(buildFile({ ...STATUS, sleepAfter: 0 })));
  zen.run(61000);
  assert.deepEqual(zen.readScreenText(), ["OFF"]);
});

test("a blank status stays blank when a button changes", () => {
  const zen = boot(generatePreview(buildFile({ parts: [] })));
  zen.tap(CROSS);
  assert.equal(zen.oled.some(Boolean), false);
});
