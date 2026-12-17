import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { countLit, FONT_SIZES, playSteps, readFrame } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE, STEPS_PAGE } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const VALUE_BOX_LEFT = 113;
const VALUE_BOX_RIGHT = 120;

const buildSizedFile = (
  file: MenuFile,
  fontSize: (typeof FONT_SIZES)[number],
  drawing: MenuFile["drawing"] = {},
): MenuFile => ({
  ...file,
  drawing: { ...file.drawing, ...drawing, screen: { ...file.drawing?.["screen"], fontSize } },
});

const captureTextAfter = (file: MenuFile, steps: readonly Step[]) => {
  const zen = boot(generatePreview(file));
  playSteps(zen, steps);
  return zen.readScreenText();
};

const VALUE_SHOW_FILE = buildMenuFile("Probe", [RAPID_FIRE], {
  listEnds: "stop",
  code: "main { if (event_press(PS5_L3)) show_value(0); }",
});
const VALUE_SHOW_STEPS: readonly Step[] = [
  "PS5_CIRCLE",
  40,
  { press: "PS5_L3" },
  10,
  { release: "PS5_L3" },
  60,
];

test("a quick message shows the whole label that the row clips before its value", () => {
  for (const fontSize of ["medium", "large"] as const) {
    const text = captureTextAfter(buildSizedFile(VALUE_SHOW_FILE, fontSize), VALUE_SHOW_STEPS);
    assert.ok(text.includes("Rapid fire"), fontSize);
  }
  const clipped = captureTextAfter(buildSizedFile(VALUE_SHOW_FILE, "medium"), []);
  assert.ok(clipped.includes("Rapid f"));
});

test("the digits editor shows the whole label and keeps the digits clear of the range", () => {
  const file = buildMenuFile("Probe", [
    { number: "Fire delay", id: "delay", minimum: 0, maximum: 999, default: 120, edit: "digits" },
  ]);
  for (const fontSize of FONT_SIZES) {
    const zen = boot(generatePreview(buildSizedFile(file, fontSize)));
    const frames = playSteps(zen, ["PS5_CROSS"]);
    assert.ok(zen.readScreenText().includes("Fire delay"), fontSize);
    assert.ok(zen.readScreenText().includes("0 to 999"), fontSize);
    assert.equal(
      countLit(readFrame(frames, 1), { left: 0, top: 40, right: SCREEN_WIDTH, bottom: 42 }),
      0,
      `${fontSize}: the digits reach the range line`,
    );
  }
});

test("a steps page shows every body line above the pager in every font", () => {
  for (const fontSize of FONT_SIZES) {
    const text = captureTextAfter(buildSizedFile(STEPS_PAGE, fontSize), [
      "PS5_DOWN",
      "PS5_CROSS",
      "PS5_RIGHT",
    ]);
    for (const line of ["Move", "Use the D-pad to", "move between rows.", "Prev", "Next"])
      assert.ok(text.includes(line), `${fontSize}: ${line} in ${JSON.stringify(text)}`);
  }
});

test("boxed values make the rows tall enough that the boxes do not touch", () => {
  const items = [
    { switch: "Rapid", id: "rapid", default: true },
    { number: "Delay", id: "delay", minimum: 0, maximum: 300, default: 80, unit: "ms" },
  ];
  const file = buildMenuFile("Probe", items, { listEnds: "stop" });
  const zen = boot(
    generatePreview(
      buildSizedFile(file, "small", { value: { border: 1 }, highlight: { invert: false } }),
    ),
  );
  const [frame] = playSteps(zen, []);
  const lines = Array.from({ length: SCREEN_HEIGHT }, (_, y) => y).filter((y) =>
    frame
      .subarray(y * SCREEN_WIDTH + VALUE_BOX_LEFT, y * SCREEN_WIDTH + VALUE_BOX_RIGHT)
      .every(Boolean),
  );
  assert.equal(lines.length, 4, `two boxes need four separate lines, found rows ${lines}`);
});
