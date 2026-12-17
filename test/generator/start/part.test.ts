import assert from "node:assert/strict";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { requireValue } from "../../require-value.ts";
import { boot } from "../../simulator/boot.ts";
import { test } from "node:test";
import { checkFrames, playFromCurrentScreen, REOPEN_STEPS } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE, SPLASH_TEXT, SPLASH_WELCOME } from "../layouts.ts";

const STEPS: readonly Step[] = [
  100,
  "PS5_CROSS",
  400,
  "PS5_DOWN",
  600,
  "PS5_UP",
  "PS5_CROSS",
  50,
  ...REOPEN_STEPS,
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_CROSS",
];

test("the stripped script draws the same frames for a splash and a welcome canvas", () => {
  checkFrames(SPLASH_WELCOME, STEPS, playFromCurrentScreen);
});

test("opening the menu during the splash or the welcome canvas skips them", () => {
  checkFrames(
    SPLASH_WELCOME,
    [100, ...REOPEN_STEPS, "PS5_CROSS", "PS5_CIRCLE", "PS5_CROSS"],
    playFromCurrentScreen,
  );
  checkFrames(
    SPLASH_WELCOME,
    [100, 1000, "PS5_DOWN", ...REOPEN_STEPS, "PS5_CROSS", "PS5_CIRCLE"],
    playFromCurrentScreen,
  );
});

const WELCOME = { parts: [{ kind: "text", text: "Hello" }] };
const STATUS = { parts: [{ kind: "text", text: "Ready" }] };

test("Welcome waits for Select even when a duration is present", () => {
  const welcome = { ...WELCOME, wait: true, seconds: 1 };
  const zen = boot(
    generatePreview(buildMenuFile("Probe", [RAPID_FIRE], { welcome, status: STATUS })),
  );
  zen.run(2000);
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
  zen.tap("PS5_CROSS");
  assert.deepEqual(zen.readScreenText(), ["Ready"]);
});

test("a timed Welcome ends after the specified duration", () => {
  const welcome = { ...WELCOME, seconds: 1 };
  const zen = boot(
    generatePreview(buildMenuFile("Probe", [RAPID_FIRE], { welcome, status: STATUS })),
  );
  zen.run(990);
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
  zen.run(20);
  assert.deepEqual(zen.readScreenText(), ["Ready"]);
});

test("Welcome appears once across restarts without suppressing Splash", () => {
  const welcome = { ...WELCOME, once: true };
  const script = generatePreview({ ...SPLASH_WELCOME, welcome, status: STATUS });
  const first = boot(script);
  first.run(500);
  assert.deepEqual(first.readScreenText(), ["Hello"]);
  first.tap("PS5_CROSS");
  const second = boot(script, { storage: first.storage });
  second.run(490);
  assert.ok(second.oled.some(Boolean));
  second.run(20);
  assert.deepEqual(second.readScreenText(), ["Ready"]);
  assert.deepEqual(second.pvarWrites, []);
});

test("the optimized splash shows the same text as the original script", () => {
  checkFrames(SPLASH_TEXT, [50, 1000], playFromCurrentScreen);
});

test("a static splash draws once and clears at the end of its second", () => {
  const zen = boot(generatePreview(SPLASH_TEXT));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["RAPID FIRE"]);
  const call = requireValue(zen.display.textCalls[0]);
  zen.run(990 - zen.now);
  assert.equal(zen.display.textCalls[0], call);
  assert.equal(zen.display.textCalls.length, 1);
  zen.run(10);
  assert.equal(zen.oled.some(Boolean), false);
  assert.deepEqual(zen.warnings, []);
});

test("an empty splash stays blank for the default duration before welcome", () => {
  const zen = boot(generatePreview({ ...SPLASH_WELCOME, splash: { parts: [] } }));
  zen.run(1490);
  assert.equal(zen.oled.some(Boolean), false);
  zen.run(10);
  assert.ok(zen.readScreenText().includes("WELCOME"));
  assert.deepEqual(zen.warnings, []);
});
