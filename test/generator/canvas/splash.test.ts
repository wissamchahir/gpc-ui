import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { requireValue } from "../../require-value.ts";
import { boot } from "../../simulator/boot.ts";
import { checkFrames, playFromCurrentScreen } from "../frames.ts";
import { SPLASH_TEXT, SPLASH_WELCOME } from "../layouts.ts";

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

test("the splash keeps durations from a tenth of a second to ten seconds", () => {
  for (const [seconds, milliseconds] of [
    [0.1, 100],
    [1.235, 1235],
    [10, 10000],
  ] as const) {
    const { model } = readResolvedMenu({ ...SPLASH_TEXT, splash: { seconds } });
    assert.deepEqual(model.splash, { parts: [], milliseconds, notes: [] });
  }
});

test("out of range durations use the nearest limit and leave a note", () => {
  for (const [seconds, milliseconds] of [
    [0.09, 100],
    [10.01, 10000],
  ] as const) {
    const { model } = readResolvedMenu({ ...SPLASH_TEXT, splash: { seconds } });
    const splash = requireValue(model.splash);
    assert.equal(splash.milliseconds, milliseconds);
    assert.deepEqual(
      splash.notes.map((note) => note.path),
      [["splash", "seconds"]],
    );
  }
});

test("a bad part and an oversized part leave notes without stopping the build", () => {
  const parts = [
    { kind: "picture", pixels: "logo.png" },
    { kind: "text", x: 999, text: "Hello" },
  ];
  const file = { ...SPLASH_TEXT, splash: { parts } };
  const { model } = readResolvedMenu(file);
  assert.deepEqual(
    model.splash?.notes.map((note) => note.path),
    [
      ["splash", "parts", 0, "pixels"],
      ["splash", "parts", 1, "x"],
    ],
  );
  const zen = boot(generatePreview(file));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
  assert.equal(zen.display.textCalls[0]?.x, 93);
  assert.deepEqual(zen.warnings, []);
});

test("a later picture covers the dark pixels too and a line can draw over it", () => {
  const parts = [
    { kind: "box", width: 5, height: 2, filled: true },
    { kind: "picture", x: 1, pixels: [".#.", "#.."] },
    { kind: "line", x: 3, toX: 3, toY: 1 },
  ];
  const zen = boot(generatePreview({ ...SPLASH_TEXT, splash: { parts } }));
  zen.step();
  assert.deepEqual(
    zen.display
      .readAscii()
      .split("\n")
      .slice(0, 2)
      .map((row) => row.slice(0, 5)),
    ["#.###", "##.##"],
  );
  assert.deepEqual(zen.warnings, []);
});

test("a text splash leaves out unused picture, circle and line drawing calls", () => {
  assert.doesNotMatch(generatePreview(SPLASH_TEXT), /\b(?:image_oled|circle_oled|line_oled)\(/);
});

test("an unreadable duration uses the default and keeps the parts", () => {
  const splash = { seconds: "long", parts: [{ kind: "text", text: "Ready" }] };
  const file = { ...SPLASH_TEXT, splash };
  const { model } = readResolvedMenu(file);
  assert.equal(model.splash?.milliseconds, 1500);
  assert.deepEqual(
    model.splash?.notes.map((note) => note.path),
    [["splash", "seconds"]],
  );
  const zen = boot(generatePreview(file));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Ready"]);
});
