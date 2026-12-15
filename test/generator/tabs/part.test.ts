import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import type { Look } from "../../../src/generator/options/catalog.ts";
import { boot } from "../../simulator/boot.ts";
import {
  captureLastStep,
  checkFrames,
  countLit,
  findFirstDifference,
  playSteps,
  readFrame,
} from "../frames.ts";
import type { Step } from "../frames.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const BOTTOM_BAR_TOP = 52;
const MARKED_LOOKS = ["underline", "filled", "boxed", "dots"] as const;

const buildPage = (title: string) => ({
  title,
  items: [{ switch: `${title} on`, id: title.toLowerCase() }],
});

function buildTabsFile(
  tabs: Look[string],
  titles: readonly string[] = ["Combat", "Aim", "Move"],
): MenuFile {
  return {
    name: "Tabs",
    status: false,
    save: false,
    drawing: { tabs },
    menu: { pages: titles.map(buildPage) },
  } as unknown as MenuFile;
}

const STEPS: readonly Step[] = ["PS5_R1", "PS5_R1", "PS5_R1", "PS5_L1", "PS5_DOWN"];

test("the stripped script draws the same frames for every tab look", () => {
  for (const look of ["arrows", ...MARKED_LOOKS])
    for (const position of ["top", "bottom"]) checkFrames(buildTabsFile({ look, position }), STEPS);
  checkFrames(buildTabsFile({ look: "boxed", anchor: "left" }), STEPS);
  checkFrames(
    buildTabsFile({ look: "underline" }, ["Combat", "Aiming", "Movement", "Extras"]),
    STEPS,
  );
});

test("a tab bar marks the current tab and moves with R1", () => {
  for (const look of MARKED_LOOKS) {
    const zen = boot(generatePreview(buildTabsFile({ look })));
    const frames = playSteps(zen, ["PS5_R1"]);
    assert.notEqual(findFirstDifference([frames[0]], [readFrame(frames, 1)]), null, look);
  }
});

test("the bottom position moves the bar to the bottom of the screen", () => {
  const countBottomRows = (position: string) => {
    const [frame] = captureLastStep(buildTabsFile({ look: "filled", position }), []);
    const area = { left: 0, top: BOTTOM_BAR_TOP, right: SCREEN_WIDTH, bottom: SCREEN_HEIGHT };
    return countLit(frame, area);
  };
  assert.ok(countBottomRows("bottom") > countBottomRows("top"));
});

test("the arrows look keeps the old script", () => {
  assert.equal(
    generatePreview(buildTabsFile({})),
    generatePreview(buildTabsFile({ look: "arrows" })),
  );
});
