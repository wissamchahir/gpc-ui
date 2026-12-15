import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import type { Look } from "../../../src/generator/options/catalog.ts";
import { tapButtons } from "../zen-input.ts";
import { checkFrames, CIRCLE, countLit, CROSS, startZen } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, MENU_TITLE } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const HALF_WIDTH = SCREEN_WIDTH / 2;
const HALF_HEIGHT = SCREEN_HEIGHT / 2;
const SCREEN = { left: 0, top: 0, right: SCREEN_WIDTH, bottom: SCREEN_HEIGHT };
const TOP_LEFT_QUARTER = { left: 0, top: 0, right: HALF_WIDTH, bottom: HALF_HEIGHT };
const BOTTOM_RIGHT_QUARTER = {
  left: HALF_WIDTH,
  top: HALF_HEIGHT,
  right: SCREEN_WIDTH,
  bottom: SCREEN_HEIGHT,
};

function buildSavedFile(saved: Record<string, unknown>, message: Look[string] = {}): MenuFile {
  return {
    name: "Saved",
    status: false,
    listEnds: "stop",
    saved,
    drawing: { message },
    menu: { title: MENU_TITLE, items: [{ switch: "Rapid fire", id: "rapid" }] },
  };
}

const STEPS: readonly Step[] = ["PS5_CROSS", "PS5_CIRCLE", 100];
const ANCHORS = ["topLeft", "center", "bottomRight"];

function captureSavedMessage(file: MenuFile) {
  const zen = startZen(file);
  tapButtons(zen, CROSS);
  zen.tap(CIRCLE);
  zen.run(100);
  return zen.oled;
}

test("the stripped script draws the same frames for every toast style and anchor", () => {
  for (const style of ["filled", "border", "plain"])
    for (const anchor of ANCHORS)
      checkFrames(buildSavedFile({ show: "toast" }, { style, anchor }), STEPS);
});

test("a filled toast lights its box, a bordered one only its edge, a plain one only its text", () => {
  const countStyledPixels = (style: string) => {
    const pixels = captureSavedMessage(
      buildSavedFile({ show: "toast" }, { style, anchor: "center" }),
    );
    return countLit(pixels, SCREEN);
  };
  assert.ok(countStyledPixels("filled") > countStyledPixels("border"));
  assert.ok(countStyledPixels("border") > countStyledPixels("plain"));
  assert.ok(countStyledPixels("plain") > 0);
});

test("the full-screen saved message sits at the selected anchor", () => {
  for (const anchor of ANCHORS)
    checkFrames(buildSavedFile({ show: "screen", anchor, icon: "tick" }), STEPS);
  const left = captureSavedMessage(buildSavedFile({ show: "screen", anchor: "topLeft" }));
  const right = captureSavedMessage(buildSavedFile({ show: "screen", anchor: "bottomRight" }));
  assert.ok(countLit(left, TOP_LEFT_QUARTER) > 0);
  assert.equal(countLit(left, BOTTOM_RIGHT_QUARTER), 0);
  assert.ok(countLit(right, BOTTOM_RIGHT_QUARTER) > 0);
  assert.equal(countLit(right, TOP_LEFT_QUARTER), 0);
});

test("a borderless toast over the list covers whole rows, not half of one", () => {
  const file = buildMenuFile(
    "Toast",
    [
      { action: "Reset all", do: "reset" },
      { switch: "Rapid fire", id: "rapid" },
      { switch: "Auto run", id: "run" },
    ],
    { listEnds: "stop", drawing: { message: { style: "plain", anchor: "center" } } },
  );
  checkFrames(file, ["PS5_CROSS", 40]);
  const zen = startZen(file);
  zen.tap(CROSS);
  zen.run(40);
  assert.equal(
    countLit(zen.oled, { left: 0, top: 24, right: SCREEN_WIDTH, bottom: 25 }),
    0,
    "the row's top line is cleared",
  );
  assert.ok(
    countLit(zen.oled, { left: 0, top: 26, right: SCREEN_WIDTH, bottom: 27 }) > 0,
    "the toast's text sits in the row",
  );
  assert.equal(
    countLit(zen.oled, { left: 0, top: 35, right: SCREEN_WIDTH, bottom: 36 }),
    0,
    "the row's bottom line is cleared",
  );
});
