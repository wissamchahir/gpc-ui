import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";

const LEGEND: MenuFile = {
  name: "Legend",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 20 },
      { menu: "Sub", items: [{ switch: "A", id: "a" }] },
    ],
  },
  drawing: { legend: { shown: true } },
};

const STEPS = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_LEFT",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_UP",
  "PS5_UP",
] as const;

test("legend: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(generateUnoptimized(LEGEND)), STEPS),
      play(boot(generatePreview(LEGEND)), STEPS),
    ),
  );
});
