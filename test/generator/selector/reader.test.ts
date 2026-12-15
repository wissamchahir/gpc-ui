import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import {
  captureLastStep,
  checkFrames,
  findFirstDifference,
  GLYPH_WIDTH,
  playSteps,
  readPixel,
} from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const ITEMS = [
  { switch: "Rapid fire", id: "rapid" },
  { choice: "Mode", id: "mode", options: ["Fire", "Always"] },
  { number: "Recoil", id: "recoil", minimum: 0, maximum: 100, default: 30 },
  { menu: "Extras", items: [{ text: "Notes", body: "Hello" }] },
];

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const BORDER_WIDTH = 3;
const HOLD_BAR_TOP = 50;
const HOLD_BAR_BOTTOM = 51;

function buildSelectorFile(
  drawing: MenuFile["drawing"] = {},
  extra: Record<string, unknown> = {},
): MenuFile {
  return buildMenuFile("Selector", [{ menu: "Weapons", selector: true, items: ITEMS, ...extra }], {
    drawing,
  });
}

const HOLD_ITEMS = [
  ITEMS[0],
  { action: "Reset", do: "reset", hold: true },
  { switch: "Auto run", id: "run" },
];

const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_LEFT",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_DOWN",
  "PS5_UP",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for every selector look", () => {
  for (const look of ["neighbors", "arrows", "both"])
    for (const frame of ["none", "line", "box"])
      checkFrames(buildSelectorFile({ selector: { look, frame } }), STEPS);
  checkFrames(
    buildSelectorFile({ selector: { align: "right", fontSize: "small", border: 1, wrap: false } }),
    STEPS,
  );
});

test("Down after the last item wraps to the first, unless wrap is off", () => {
  const first = captureLastStep(buildSelectorFile(), ["PS5_CROSS"]);
  const wrapSteps = ["PS5_CROSS", "PS5_DOWN", "PS5_DOWN", "PS5_DOWN", "PS5_DOWN"];
  assert.equal(findFirstDifference(first, captureLastStep(buildSelectorFile(), wrapSteps)), null);
  const unwrapped = buildSelectorFile({ selector: { wrap: false } });
  assert.equal(
    findFirstDifference(
      captureLastStep(unwrapped, ["PS5_CROSS"]),
      captureLastStep(unwrapped, ["PS5_CROSS", "PS5_UP"]),
    ),
    null,
  );
  assert.notEqual(
    findFirstDifference(
      captureLastStep(unwrapped, wrapSteps.slice(0, 4)),
      captureLastStep(unwrapped, ["PS5_CROSS"]),
    ),
    null,
  );
});

test("Cross opens a submenu and Circle comes back, as in a list", () => {
  const opened = ["PS5_CROSS", "PS5_UP", "PS5_CROSS"];
  const inside = captureLastStep(buildSelectorFile(), opened);
  const back = captureLastStep(buildSelectorFile(), [...opened, "PS5_CIRCLE"]);
  const before = captureLastStep(buildSelectorFile(), ["PS5_CROSS", "PS5_UP"]);
  assert.notEqual(findFirstDifference(inside, before), null);
  assert.equal(findFirstDifference(back, before), null);
});

test("Cross and Right change a setting in the middle", () => {
  const before = captureLastStep(buildSelectorFile(), ["PS5_CROSS"]);
  assert.notEqual(
    findFirstDifference(before, captureLastStep(buildSelectorFile(), ["PS5_CROSS", "PS5_CROSS"])),
    null,
  );
  const numberSteps = ["PS5_CROSS", "PS5_DOWN", "PS5_DOWN"];
  assert.notEqual(
    findFirstDifference(
      captureLastStep(buildSelectorFile(), numberSteps),
      captureLastStep(buildSelectorFile(), [...numberSteps, "PS5_RIGHT"]),
    ),
    null,
  );
});

test("a selector rejects headers", () => {
  assert.throws(
    () => readResolvedMenu(buildSelectorFile({}, { items: [...ITEMS, { header: "More" }] })),
    /no headers/,
  );
});

test("a selector with one item builds, and Up and Down keep it", () => {
  const single = buildSelectorFile({}, { items: [{ action: "Only", id: "only" }] });
  const opened = captureLastStep(single, []);
  assert.equal(findFirstDifference(opened, captureLastStep(single, ["PS5_DOWN", "PS5_UP"])), null);
});

test("with two items the other item shows once, on the side it sits", () => {
  const pair = { items: [ITEMS[0], ITEMS[1]] };
  const wrapped = buildSelectorFile({}, pair);
  const unwrapped = buildSelectorFile({ selector: { wrap: false } }, pair);
  for (const steps of [[], ["PS5_DOWN"]] satisfies Step[][])
    assert.equal(
      findFirstDifference(captureLastStep(wrapped, steps), captureLastStep(unwrapped, steps)),
      null,
    );
});

test("a label too long for the screen is cut to fit", () => {
  const longLabel = "Rapid fire everywhere";
  const file = buildSelectorFile(
    { selector: { frame: "box", border: 1 } },
    { items: [{ action: longLabel, id: "long" }, ITEMS[1]] },
  );
  const label = readResolvedMenu(file).items.find((item) => longLabel.startsWith(item.label));
  assert.ok(label && label.label.length * GLYPH_WIDTH <= SCREEN_WIDTH - 2 * BORDER_WIDTH);
});

interface Shape {
  readonly pixels: readonly number[];
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const NEIGHBOR_OFFSETS = [-1, 0, 1];

const findColumn = (position: number) => position % SCREEN_WIDTH;

const findRow = (position: number) => Math.floor(position / SCREEN_WIDTH);

const findLitNeighbors = (frame: Uint8Array, position: number) =>
  NEIGHBOR_OFFSETS.flatMap((deltaY) =>
    NEIGHBOR_OFFSETS.map((deltaX) => ({
      x: findColumn(position) + deltaX,
      y: findRow(position) + deltaY,
    })),
  )
    .filter(({ x, y }) => x >= 0 && x < SCREEN_WIDTH && y >= 0 && y < SCREEN_HEIGHT)
    .map(({ x, y }) => y * SCREEN_WIDTH + x)
    .filter((neighbor) => frame[neighbor]);

const measureShape = (pixels: readonly number[]): Shape => {
  const columns = pixels.map(findColumn);
  const rows = pixels.map(findRow);
  return {
    pixels,
    left: Math.min(...columns),
    right: Math.max(...columns),
    top: Math.min(...rows),
    bottom: Math.max(...rows),
  };
};

const findShapes = (frame: Uint8Array) => {
  const visited = new Set<number>();
  const shapes: Shape[] = [];
  for (const [start, lit] of frame.entries()) {
    if (!lit || visited.has(start)) continue;
    const pixels = [start];
    visited.add(start);
    for (const position of pixels)
      for (const neighbor of findLitNeighbors(frame, position)) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        pixels.push(neighbor);
      }
    shapes.push(measureShape(pixels));
  }
  return shapes;
};

test("with neighbors and arrows the middle item is bigger, and no arrow touches a label", () => {
  const items = ITEMS.with(1, {
    choice: "Fire mode",
    id: "fire_mode",
    options: ["Single", "Burst"],
  });
  const file = buildSelectorFile({ selector: { look: "both" } }, { items });
  for (const steps of [["PS5_CROSS"], ["PS5_CROSS", "PS5_DOWN"], ["PS5_CROSS", "PS5_UP"]]) {
    const [frame] = captureLastStep(file, steps);
    const shapes = findShapes(frame);
    const arrows = shapes.filter(
      (shape) =>
        shape.right - shape.left === 6 &&
        shape.bottom - shape.top === 3 &&
        shape.pixels.length === 16,
    );
    assert.equal(arrows.length, 2, "an up and a down arrow");
    for (const arrow of arrows)
      for (let y = arrow.top - 1; y <= arrow.bottom + 1; y++)
        for (let x = arrow.left - 2; x <= arrow.right + 2; x++)
          if (!arrow.pixels.includes(y * SCREEN_WIDTH + x))
            assert.equal(
              readPixel(frame, x, y),
              0,
              `the arrow at ${arrow.left},${arrow.top} has room`,
            );
    const tallest = Math.max(
      ...shapes.filter((shape) => shape.top > 22).map((shape) => shape.bottom - shape.top + 1),
    );
    assert.ok(tallest > 10, `the middle label is ${tallest} pixels high, not the small font`);
  }
});

test("holding a hold action fills a bar under its label, and letting go clears it", () => {
  const file = buildSelectorFile({}, { items: HOLD_ITEMS });
  const captureHeld = (milliseconds: number) =>
    captureLastStep(file, ["PS5_CROSS", "PS5_DOWN", { press: "PS5_CROSS" }, milliseconds])[0];
  const measureBar = (frame: Uint8Array) => {
    let width = 0;
    while (
      width < SCREEN_WIDTH - 2 &&
      readPixel(frame, 1 + width, HOLD_BAR_TOP) &&
      readPixel(frame, 1 + width, HOLD_BAR_BOTTOM)
    )
      width++;
    return width;
  };
  const widths = [
    measureBar(captureHeld(250)),
    measureBar(captureHeld(500)),
    measureBar(captureHeld(900)),
  ] as const;
  assert.ok(widths[0] > 0 && widths[0] < widths[1] && widths[1] < widths[2], String(widths));
  const released = captureLastStep(file, [
    "PS5_CROSS",
    "PS5_DOWN",
    { press: "PS5_CROSS" },
    250,
    { release: "PS5_CROSS" },
    40,
  ]);
  assert.equal(measureBar(released[0]), 0);
  checkFrames(file, [
    "PS5_CROSS",
    "PS5_DOWN",
    { press: "PS5_CROSS" },
    300,
    { release: "PS5_CROSS" },
    40,
  ]);
});

test("a large label stays whole on every frame of a hold", () => {
  const file = buildSelectorFile({ selector: { fontSize: "large" } }, { items: HOLD_ITEMS });
  const opened: readonly Step[] = ["PS5_CROSS", "PS5_DOWN"];
  const [stillFrame] = captureLastStep(file, opened);
  const frames = playSteps(boot(generatePreview(file)), [
    ...opened,
    { press: "PS5_CROSS" },
    ...Array.from({ length: 45 }, () => 20),
  ]).slice(opened.length + 1);
  for (const [index, frame] of frames.entries()) {
    const changed = frame.findIndex(
      (pixel, position) =>
        pixel !== stillFrame[position] &&
        !(pixel && findRow(position) >= HOLD_BAR_TOP && findRow(position) <= HOLD_BAR_BOTTOM),
    );
    assert.equal(
      changed,
      -1,
      `frame ${index} changes pixel ${findColumn(changed)},${findRow(changed)}`,
    );
  }
});
