import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const ITEMS: readonly DrawingItem[] = [
  { switch: "Aim", id: "aim", default: true },
  { number: "Speed", id: "speed", minimum: 0, maximum: 10, default: 5 },
];
const buildFile = (status: unknown): MenuFile =>
  buildMenuFile("Probe", [...ITEMS], { listEnds: "stop", status });
const ROWS = buildFile({ show: ["aim", "speed"] });
const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_LEFT",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
  20,
];

function bootClosedMenu(file: MenuFile): Zen {
  const zen = boot(generatePreview(file));
  zen.run(30);
  return zen;
}

test("the stripped script draws the same frames for status rows", () => {
  checkFrames(ROWS, STEPS);
});

test("the closed menu lists the shown settings with their values", () => {
  const zen = bootClosedMenu(ROWS);
  assert.deepEqual(zen.readScreenText(), ["Probe", "Aim", "ON", "Speed", "5"]);
});

test("a given hint replaces the input display", () => {
  const zen = bootClosedMenu(buildFile({ hint: "Hold L2 + OPTIONS" }));
  assert.deepEqual(zen.readScreenText(), ["Probe", "Hold L2 + OPTIONS"]);
});

test('"show" can name an info row\'s variable, which follows the code while you play', () => {
  const file = buildMenuFile("Probe", [{ info: "Load", value: "my_load" }, ...ITEMS], {
    status: { show: ["my_load", "aim"] },
    code: "int my_load;\nmain { if (event_press(PS5_TRIANGLE)) my_load = my_load + 7; }",
  });
  const zen = bootClosedMenu(file);
  assert.deepEqual(zen.readScreenText(), ["Probe", "Load", "0", "Aim", "ON"]);
  zen.tap("PS5_TRIANGLE");
  zen.run(30);
  assert.deepEqual(zen.readScreenText(), ["Probe", "Load", "7", "Aim", "ON"]);
});
