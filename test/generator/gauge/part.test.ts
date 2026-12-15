import { test } from "node:test";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";

const buildGaugeMenu = (gauge: DrawingItem, code?: string): MenuFile =>
  buildMenuFile("Gauge", [RAPID_FIRE, gauge], code ? { code } : {});

const SETTING = {
  gauge: "Speed",
  id: "speed",
  minimum: 0,
  maximum: 100,
  default: 50,
  step: 10,
  unit: "%",
};

const CHANGES: readonly Step[] = [
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_LEFT",
  { press: "PS5_RIGHT" },
  1500,
  { release: "PS5_RIGHT" },
  "PS5_CROSS",
  "PS5_CIRCLE",
];

for (const look of ["ticks", "needle", "filled"])
  test(`the stripped script draws the same frames for a ${look} gauge`, () => {
    checkFrames(buildGaugeMenu({ ...SETTING, look, showLimits: true }), CHANGES);
  });

test("the stripped script draws the same frames for a gauge with its label below", () => {
  checkFrames(
    buildGaugeMenu({
      ...SETTING,
      labelPosition: "below",
      decimals: 1,
      maximum: 10,
      default: 5,
      step: 0.5,
    }),
    CHANGES,
  );
});

test("the stripped script draws the same frames for a live gauge", () => {
  checkFrames(
    buildGaugeMenu(
      { gauge: "Battery", value: "level", minimum: 0, maximum: 100, unit: "%", look: "filled" },
      "int level;\nint wait;\nmain { wait++; if (wait >= 10) { wait = 0; level = (level + 7) % 101; } }",
    ),
    ["PS5_DOWN", "PS5_CROSS", 200, 400, 800, "PS5_RIGHT", 300, "PS5_CIRCLE"],
  );
});
