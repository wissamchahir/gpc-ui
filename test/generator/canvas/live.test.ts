import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import { GENERATED_CONSTANTS } from "../../../src/gpc/constants.generated.ts";
import { boot } from "../../simulator/boot.ts";
import { requireValue } from "../../require-value.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";

const INPUT = { kind: "level", input: "LX" };
const VALUE = { kind: "value", source: "setting", setting: "delay" };
const DELAY = {
  number: "Delay",
  id: "delay",
  minimum: -32.768,
  maximum: 9.999,
  decimals: 3,
  unit: "ms",
  default: 0.003,
};
const { PS5_LX, PS5_R2 } = GENERATED_CONSTANTS;

test("the widest signed decimal and its unit fit at the bottom right", () => {
  const status = { parts: [{ ...VALUE, x: 127, y: 63 }] };
  const code = "main { if (get_ival(PS5_R1)) setting[DELAY] = -99999; }";
  const zen = boot(generatePreview(buildMenuFile("Probe", [DELAY], { status, code })));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["0.003ms"]);
  zen.press("PS5_R1");
  zen.run(30);
  const call = requireValue(zen.display.textCalls[0]);
  assert.equal(call.text, "-32.768ms");
  assert.equal(call.x, 65);
  assert.equal(call.y, 54);
  assert.deepEqual(zen.warnings, []);
});

test("a number wider than the largest font stops at the last whole character", () => {
  const status = { parts: [{ ...VALUE, font: "large", invert: true }] };
  const zen = boot(
    generatePreview(buildMenuFile("Probe", [{ ...DELAY, default: -32.768 }], { status })),
  );
  zen.step();
  const call = requireValue(zen.display.textCalls[0]);
  assert.equal(call.text, "-32.768m");
  assert.equal(call.color, 0);
  assert.deepEqual(zen.warnings, []);
});

test("a choice reserves its longest label and clamps a changed index", () => {
  const mode = { choice: "Mode", id: "mode", options: ["A", "Automatic"] };
  const status = { parts: [{ ...VALUE, setting: "mode", x: 120 }] };
  const code = "main { if (get_ival(PS5_R1)) setting[MODE] = 100; }";
  const zen = boot(generatePreview(buildMenuFile("Probe", [mode], { status, code })));
  zen.step();
  assert.equal(zen.display.textCalls[0]?.x, 65);
  zen.press("PS5_R1");
  zen.run(30);
  assert.deepEqual(zen.readScreenText(), ["Automatic"]);
  assert.deepEqual(zen.warnings, []);
});

test("switch words, several selections and both range ends use their own slots", () => {
  const items = [
    { ...RAPID_FIRE, on: "Enabled", off: "Disabled" },
    { range: "Span", id: "span", minimum: 0, maximum: 99, default: [3, 10] },
    { multiple: "Parts", id: "many", options: ["X", "Y", "Z"], default: ["X", "Z"] },
  ];
  const parts = ["rapid_fire", "span", "many"].map((setting, index) => ({
    ...VALUE,
    setting,
    y: index * 12,
  }));
  const code = "main { if (get_ival(PS5_R1)) setting[SPAN_HIGH] = 9999; }";
  const zen = boot(generatePreview(buildMenuFile("Probe", items, { status: { parts }, code })));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Disabled", "3-10", "2 on"]);
  zen.press("PS5_R1");
  zen.run(30);
  assert.deepEqual(zen.readScreenText(), ["Disabled", "3-99", "2 on"]);
  assert.deepEqual(zen.warnings, []);
});

test("a profile reserves its longest unpadded name and clamps its index", () => {
  const status = { parts: [{ kind: "value", source: "profile", x: 127 }] };
  const file = buildMenuFile("Probe", [{ profile: "Profile" }], {
    status,
    profiles: { count: 2, names: ["A", "Ranked"] },
    save: {},
    code: "main { if (get_ival(PS5_R1)) profile = 20; }",
  });
  const zen = boot(generatePreview(file));
  zen.step();
  assert.equal(zen.display.textCalls[0]?.x, 86);
  assert.deepEqual(zen.readScreenText(), ["A"]);
  zen.press("PS5_R1");
  zen.run(30);
  assert.deepEqual(zen.readScreenText(), ["Ranked"]);
  assert.deepEqual(zen.warnings, []);
});

test("an unrelated input and a hidden canvas leave the visible level untouched", () => {
  const file = buildMenuFile("Probe", [RAPID_FIRE], {
    splash: { parts: [INPUT] },
    status: { parts: [{ kind: "level", input: "R2" }] },
  });
  const zen = boot(generatePreview(file));
  zen.step();
  const first = requireValue(zen.display.textCalls[0]);
  zen.setInput(PS5_R2, 100);
  zen.run(50);
  assert.equal(zen.display.textCalls[0], first);
  zen.setInput(PS5_LX, -100);
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["-100"]);
  const changed = requireValue(zen.display.textCalls[0]);
  zen.run(50);
  assert.equal(zen.display.textCalls[0], changed);
  assert.deepEqual(zen.warnings, []);
});

test("a bar redraws only when its filled width changes", () => {
  const status = {
    parts: [
      { kind: "text", text: "Level", y: 10 },
      { kind: "level", input: "R2", show: "bar", width: 10, height: 1 },
    ],
  };
  const zen = boot(generatePreview(buildMenuFile("Probe", [RAPID_FIRE], { status })));
  zen.setInput(PS5_R2, -30);
  zen.step();
  const first = requireValue(zen.display.textCalls[0]);
  zen.setInput(PS5_R2, 9);
  zen.step();
  assert.equal(zen.display.textCalls[0], first);
  zen.setInput(PS5_R2, 10);
  zen.step();
  assert.equal(zen.oled[0], 1);
  assert.equal(zen.oled[1], 0);
  zen.setInput(PS5_R2, 100);
  zen.step();
  assert.equal(zen.oled[9], 1);
  assert.equal(zen.oled[10], 0);
  assert.deepEqual(zen.warnings, []);
});

test("a missing profile or setting leaves a note and keeps later parts", () => {
  const parts = [{ kind: "value", source: "profile" }, VALUE, { kind: "text", text: "Hello" }];
  const file = buildMenuFile("Probe", [RAPID_FIRE], { welcome: { parts } });
  const { model } = readResolvedMenu(file);
  assert.deepEqual(
    model.welcome?.notes.map((note) => note.path),
    [
      ["welcome", "parts", 0, "source"],
      ["welcome", "parts", 1, "setting"],
    ],
  );
  const zen = boot(generatePreview(file));
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
});

test("the saver updates a shown stick below the wake threshold", () => {
  const file = buildMenuFile("Probe", [RAPID_FIRE], { screenSaver: { after: 5, parts: [INPUT] } });
  const zen = boot(generatePreview(file));
  zen.run(5000);
  assert.deepEqual(zen.readScreenText(), ["0"]);
  zen.setInput(PS5_LX, -10);
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["-10"]);
  zen.setInput(PS5_LX, -100);
  zen.step();
  assert.equal(zen.oled.some(Boolean), false);
  assert.deepEqual(zen.warnings, []);
});
