import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { tapButtons } from "../zen-input.ts";
import { checkFrames, CROSS, startZen } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const buildMenu = (item: DrawingItem): MenuFile =>
  buildMenuFile("Test", [item], { listEnds: "stop" });

const COUNT = buildMenu({
  number: "Count",
  id: "count",
  minimum: 0,
  maximum: 30000,
  default: 1500,
});
const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_LEFT",
  "PS5_UP",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_UP",
  "PS5_CIRCLE",
];

const readScreenWords = (file: MenuFile) => {
  const zen = startZen(file);
  tapButtons(zen, CROSS);
  return zen.readScreenText();
};

test("the stripped script draws the same frames for the digit editor", () => {
  checkFrames(COUNT, STEPS);
});

test("the editor shows the label, the range with its unit and decimals, and the footer", () => {
  assert.deepEqual(
    readScreenWords(
      buildMenu({
        number: "Offset",
        id: "offset",
        minimum: -500,
        maximum: 500,
        default: 10,
        edit: "digits",
      }),
    ).filter((word) => /\D/.test(word) && word !== "+"),
    ["Offset", "-500 to 500", "✕", "Keep", "○", "Cancel"],
  );
  assert.ok(
    readScreenWords(
      buildMenu({
        number: "Gain",
        id: "gain",
        minimum: 0,
        maximum: 99.5,
        step: 0.5,
        decimals: 1,
        unit: "%",
        default: 10,
        edit: "digits",
      }),
    ).includes("0.0 to 99.5%"),
  );
});
