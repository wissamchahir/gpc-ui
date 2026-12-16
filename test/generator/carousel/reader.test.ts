import assert from "node:assert/strict";
import { test } from "node:test";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, checkFrames, findFirstDifference } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, MENU_TITLE } from "../layouts.ts";

const RING = ["..####..", ".#....#.", "#..##..#", "#..##..#", ".#....#.", "..####.."];

const ITEMS: DrawingItem[] = [
  { menu: "Aim", icon: RING, items: [{ switch: "Assist", id: "assist" }] },
  { menu: "Fire", items: [{ switch: "Rapid", id: "rapid" }] },
  { action: "Reset", do: "reset" },
];

function buildCarouselFile(
  drawing: MenuFile["drawing"] = {},
  items: DrawingItem[] = ITEMS,
): MenuFile {
  return buildMenuFile(
    "Carousel",
    [
      { menu: "Modes", carousel: true, items },
      { switch: "Other", id: "other" },
    ],
    { drawing },
  );
}

const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_LEFT",
  "PS5_CROSS",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for every carousel look", () => {
  checkFrames(buildCarouselFile(), STEPS);
  checkFrames(buildCarouselFile({ carousel: { look: "name", dots: true, arrows: false } }), STEPS);
  checkFrames(buildCarouselFile({ carousel: { peek: true, wrap: false, border: 1 } }), STEPS);
});

test("Left and Right move one item, and wrap goes round", () => {
  const file = buildCarouselFile();
  const first = captureLastStep(file, ["PS5_CROSS"]);
  assert.notEqual(
    findFirstDifference(first, captureLastStep(file, ["PS5_CROSS", "PS5_RIGHT"])),
    null,
  );
  assert.equal(
    findFirstDifference(
      first,
      captureLastStep(file, ["PS5_CROSS", "PS5_RIGHT", "PS5_RIGHT", "PS5_RIGHT"]),
    ),
    null,
  );
  const unwrapped = buildCarouselFile({ carousel: { wrap: false } });
  assert.equal(
    findFirstDifference(
      captureLastStep(unwrapped, ["PS5_CROSS"]),
      captureLastStep(unwrapped, ["PS5_CROSS", "PS5_LEFT"]),
    ),
    null,
  );
});

test("Cross opens the item in the middle", () => {
  const file = buildCarouselFile();
  assert.notEqual(
    findFirstDifference(
      captureLastStep(file, ["PS5_CROSS"]),
      captureLastStep(file, ["PS5_CROSS", "PS5_CROSS"]),
    ),
    null,
  );
});

test("a carousel refuses settings and a second screen kind", () => {
  assert.throws(
    () => readResolvedMenu(buildCarouselFile({}, [{ switch: "A", id: "a" }])),
    /A carousel only holds items/,
  );
  assert.throws(
    () =>
      readResolvedMenu({
        ...buildCarouselFile(),
        menu: {
          title: MENU_TITLE,
          items: [{ menu: "M", carousel: true, grid: true, items: ITEMS }],
        },
      }),
    /A menu has one layout/,
  );
});
