import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import { boot } from "../../../simulator/boot.ts";
import { open, play, tapButtons, areFramesSame } from "../../zen-input.ts";

const FILE: MenuFile = {
  name: "BarAction",
  status: false,
  save: false,
  listEnds: "stop",
  menu: {
    title: "MENU",
    items: [
      {
        number: "Pull down",
        id: "pull_down",
        minimum: 0,
        maximum: 100,
        default: 30,
        bar: true,
        step: 10,
      },
      { number: "Delay", id: "delay", minimum: 0, maximum: 300, default: 60, step: 5 },
      { action: "Calibrate", id: "calibrate" },
      { action: "Search", id: "search", confirm: "Search now?" },
    ],
  },
  code: "int calibrated;\nint searched;\nmain { if (menu_action == ACTION_CALIBRATE) calibrated++; if (menu_action == ACTION_SEARCH) searched++; }",
};

const BAR_REGION = { left: 70, top: 12, width: 52, height: 12 } as const;

const SHARED_STEPS = ["PS5_RIGHT", "PS5_DOWN", "PS5_DOWN", "PS5_CROSS"] as const;

interface Region {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const countLitPixels = (frame: Uint8Array, { left, top, width, height }: Region) =>
  Array.from({ length: height }, (_, offset) => {
    const start = (top + offset) * 128 + left;
    return frame.slice(start, start + width).filter(Boolean).length;
  }).reduce((total, count) => total + count, 0);

test("a number with bar: true is drawn as a bar that grows and shrinks with the value", () => {
  const frames = play(boot(generatePreview(FILE)), [
    "PS5_RIGHT",
    "PS5_RIGHT",
    "PS5_RIGHT",
    "PS5_LEFT",
  ]);
  const filled = frames.map((frame) => countLitPixels(frame, BAR_REGION));
  assert.ok(filled[1] !== filled[0], `the bar did not change: ${filled.join(" ")}`);
  assert.ok(
    filled[3] !== filled[2] && filled[4] === filled[2],
    `the bar did not go back: ${filled.join(" ")}`,
  );
});

test("your own button sets menu_action for one cycle and your code can compare it with ACTION_ID", () => {
  const zen = boot(generatePreview(FILE));
  open(zen);
  tapButtons(zen, "PS5_DOWN", "PS5_DOWN");
  assert.equal(zen.readVariable("calibrated"), 0);
  zen.tap("PS5_CROSS");
  zen.run(100);
  assert.equal(zen.readVariable("calibrated"), 1);
  assert.equal(zen.readVariable("searched"), 0);
});

test("the bar and the buttons draw the same in the raw library and the stripped script", () => {
  assert.ok(
    areFramesSame(
      play(boot(generateUnoptimized(FILE)), SHARED_STEPS),
      play(boot(generatePreview(FILE)), SHARED_STEPS),
    ),
  );
});
