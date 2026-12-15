import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, checkFrames, CROSS } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESTYLED_TABLE, TABLE_PAGE } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const TITLE_BOTTOM = 12;
const INSPECTED_WIDTH = 64;

const LEAD_IN_STEPS: readonly Step[] = [
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_DOWN",
];
const TABLE_WALK: readonly Step[] = [
  ...LEAD_IN_STEPS,
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_UP",
  "PS5_CIRCLE",
];

const CASES = [
  { name: "a table", file: TABLE_PAGE, steps: TABLE_WALK },
  { name: "a restyled table", file: RESTYLED_TABLE, steps: TABLE_WALK },
];

for (const { name, file, steps } of CASES) {
  test(`the stripped script draws the same frames for ${name}`, () => {
    checkFrames(file, steps);
  });
}

const buildTableFile = (font: string): MenuFile => ({
  name: "Table",
  status: false,
  save: false,
  menu: {
    title: "TABLE",
    items: [
      {
        table: "Maps",
        font,
        header: false,
        columns: ["Map", "Size"],
        rows: [
          ["Dust", 12],
          ["Mill", 24],
          ["Port", 95],
        ],
      },
    ],
  },
});

const measureInkHeight = (font: string) => {
  const [frame] = captureLastStep(buildTableFile(font), [CROSS]);
  const rows = Array.from({ length: SCREEN_HEIGHT }, (_, y) => y).filter(
    (y) =>
      y > TITLE_BOTTOM &&
      frame.slice(y * SCREEN_WIDTH, y * SCREEN_WIDTH + INSPECTED_WIDTH).some(Boolean),
  );
  const [first] = rows;
  if (first === undefined) return 0;
  const gapIndex = rows.findIndex((y, index) => y !== first + index);
  return gapIndex === -1 ? rows.length : gapIndex;
};

test("a table's rows grow from small to medium to large", () => {
  const small = measureInkHeight("small");
  const medium = measureInkHeight("medium");
  const large = measureInkHeight("large");
  assert.ok(small < medium, `small ${small}, medium ${medium}`);
  assert.ok(medium < large, `medium ${medium}, large ${large}`);
});

test("a hidden header doesn't widen a table's columns", () => {
  checkFrames(buildTableFile("large"), ["PS5_CROSS", "PS5_DOWN", "PS5_DOWN", "PS5_UP"]);
});
