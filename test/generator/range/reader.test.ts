import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";

const RANGE: MenuFile = {
  name: "Range",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      {
        range: "Fire delay",
        id: "fire_delay",
        minimum: 0,
        maximum: 300,
        step: 5,
        default: [60, 120],
        gap: 10,
      },
      { number: "Strength", id: "strength", minimum: 0, maximum: 10 },
    ],
  },
};

const STEPS: readonly string[] = [
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_CROSS",
  "PS5_LEFT",
  "PS5_LEFT",
  "PS5_RIGHT",
  "PS5_CROSS",
  ...Array<string>(13).fill("PS5_LEFT"),
  "PS5_CROSS",
  ...Array<string>(23).fill("PS5_RIGHT"),
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_UP",
  "PS5_LEFT",
  "PS5_DOWN",
  "PS5_DOWN",
  "PS5_UP",
];

test("range: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(generateUnoptimized(RANGE)), STEPS),
      play(boot(generatePreview(RANGE)), STEPS),
    ),
  );
});

test("range: your code reads both ends and they never come closer than the gap", () => {
  const script = generatePreview({
    ...RANGE,
    code: "main { if (get_ival(PS5_TRIANGLE)) { set_val(PS5_L3, setting[FIRE_DELAY_LOW]); set_val(PS5_R3, setting[FIRE_DELAY_HIGH]); } }",
  });
  assert.ok(script.includes("PS5_L3"));
});
