import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { play, areFramesSame } from "../zen-input.ts";
import { requireValue } from "../../require-value.ts";

const SEVERAL: MenuFile = {
  name: "Several",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      {
        multiple: "Fire with",
        id: "fire_with",
        options: ["Pistol", "SMG", "Rifle"],
        default: ["SMG"],
      },
      { number: "Fire delay", id: "fire_delay", minimum: 20, maximum: 300, step: 5, default: 60 },
    ],
  },
};

const STEPS = [
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_UP",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CIRCLE",
] as const;

test("several: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(generateUnoptimized(SEVERAL)), STEPS),
      play(boot(generatePreview(SEVERAL)), STEPS),
    ),
  );
});

test("several: each option is a bit of the setting your code reads", () => {
  const frames = play(boot(generatePreview(SEVERAL)), ["PS5_DOWN"]);
  const toggled = play(boot(generatePreview(SEVERAL)), [
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_CROSS",
    "PS5_CIRCLE",
  ]);
  assert.ok(!areFramesSame([requireValue(frames[1])], [requireValue(toggled[4])]));
});
