import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { open, play, areFramesSame } from "../zen-input.ts";

const FORMAT: MenuFile = {
  name: "Format",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      {
        number: "Offset",
        id: "offset",
        minimum: -50,
        maximum: 50,
        step: 5,
        default: 0,
        wrap: true,
      },
      {
        number: "Gain",
        id: "gain",
        minimum: 0,
        maximum: 3,
        default: 1,
        step: 0.1,
        decimals: 1,
        unit: "x",
      },
      {
        number: "Delay",
        id: "delay",
        minimum: 0,
        maximum: 1000,
        step: 250,
        default: 500,
        unit: "ms",
      },
    ],
  },
};

const STEPS = ["PS5_DOWN", "PS5_LEFT", "PS5_DOWN", "PS5_RIGHT", "PS5_DOWN", "PS5_LEFT"] as const;

test("format: the raw library and the stripped script draw the same frames", () => {
  assert.ok(
    areFramesSame(
      play(boot(generateUnoptimized(FORMAT)), STEPS),
      play(boot(generatePreview(FORMAT)), STEPS),
    ),
  );
});

test("format: the screen shows the unit, the decimal point and the minus sign", () => {
  const zen = boot(generatePreview(FORMAT));
  open(zen);
  play(zen, ["PS5_DOWN", "PS5_LEFT"]);
  assert.deepEqual(zen.readScreenText().slice(-5), ["-5", "Gain", "1.0x", "Delay", "500ms"]);
});
